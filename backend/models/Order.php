<?php
/**
 * Modelo de Pedido
 * Representa la tabla 'orders' de la base de datos
 */
class Order {
    private $pdo;
    private $table = 'orders';

    public function __construct($pdo) {
        $this->pdo = $pdo;
    }

    private function decodeProducts($products) {
        if (is_array($products)) return $products;
        if (!is_string($products)) return [];
        $decoded = json_decode($products, true);
        return is_array($decoded) ? $decoded : [];
    }

    private function getProductsForEntrepreneur($products, $entrepreneurId) {
        return array_values(array_filter(
            $this->decodeProducts($products),
            static fn($product) => is_array($product)
                && (int) ($product['entrepreneur_id'] ?? 0) === (int) $entrepreneurId
        ));
    }

    private function moneyToCents($amount) {
        return (int) round((float) $amount * 100);
    }

    private function centsToMoney($amount) {
        return number_format($amount / 100, 2, '.', '');
    }

    private function enrichProducts($products) {
        $productIds = array_values(array_unique(array_filter(array_map(
            static fn($product) => (int) ($product['product_id'] ?? 0),
            $products
        ))));
        if (!$productIds) return $products;
        $placeholders = implode(',', array_fill(0, count($productIds), '?'));
        $stmt = $this->pdo->prepare("SELECT p.id, p.images, u.id AS seller_id, u.name AS seller_name, u.location AS seller_location, u.maps_url AS seller_maps_url, u.profile_image AS seller_image FROM products p LEFT JOIN users u ON u.id = p.entrepreneur_id WHERE p.id IN ($placeholders)");
        $stmt->execute($productIds);
        $details = [];
        foreach ($stmt->fetchAll() as $detail) {
            $detail['images'] = json_decode($detail['images'], true) ?: [];
            $details[(int) $detail['id']] = $detail;
        }
        foreach ($products as &$product) {
            $detail = $details[(int) ($product['product_id'] ?? 0)] ?? [];
            $product['images'] = $product['images'] ?? ($detail['images'] ?? []);
            $product['seller_id'] = $product['seller_id'] ?? ($detail['seller_id'] ?? null);
            $product['seller_name'] = $product['seller_name'] ?? ($detail['seller_name'] ?? 'Taller artesanal');
            $product['seller_location'] = $product['seller_location'] ?? ($detail['seller_location'] ?? 'Ubicación pendiente');
            $product['seller_maps_url'] = $product['seller_maps_url'] ?? ($detail['seller_maps_url'] ?? null);
            $product['seller_image'] = $product['seller_image'] ?? ($detail['seller_image'] ?? null);
        }
        return $products;
    }

    public function getAll() {
        $stmt = $this->pdo->query("
            SELECT o.*, u.name as client_name, u.email as client_email 
            FROM {$this->table} o
            JOIN users u ON o.user_id = u.id
            ORDER BY o.created_at DESC
        ");
        $orders = $stmt->fetchAll();
        foreach ($orders as &$order) {
            $order['products'] = $this->enrichProducts(json_decode($order['products'], true) ?: []);
        }
        return $orders;
    }

    public function getByEntrepreneur($entrepreneurId) {
        $stmt = $this->pdo->prepare("
            SELECT o.*, u.name as client_name, u.email as client_email 
            FROM {$this->table} o
            JOIN users u ON o.user_id = u.id
            ORDER BY o.created_at DESC
        ");
        $stmt->execute();
        $orders = [];
        foreach ($stmt->fetchAll() as $order) {
            $products = $this->getProductsForEntrepreneur($order['products'], $entrepreneurId);
            if (!$products) continue;
            $order['products'] = $this->enrichProducts($products);
            $orders[] = $this->scopeOrderToEntrepreneur($order, $entrepreneurId);
        }
        return $orders;
    }

    public function getByClient($clientId) {
        $stmt = $this->pdo->prepare("
            SELECT o.*, u.name as client_name, u.email as client_email 
            FROM {$this->table} o
            JOIN users u ON o.user_id = u.id
            WHERE o.user_id = ?
            ORDER BY o.created_at DESC
        ");
        $stmt->execute([$clientId]);
        $orders = $stmt->fetchAll();
        foreach ($orders as &$order) {
            $order['products'] = $this->enrichProducts(json_decode($order['products'], true) ?: []);
            unset($order['payment_receipt']);
        }
        return $orders;
    }

    public function getById($id) {
        $stmt = $this->pdo->prepare("
            SELECT o.*, u.name as client_name, u.email as client_email 
            FROM {$this->table} o
            JOIN users u ON o.user_id = u.id
            WHERE o.id = ?
        ");
        $stmt->execute([$id]);
        $order = $stmt->fetch();
        if ($order) {
            $order['products'] = $this->enrichProducts(json_decode($order['products'], true) ?: []);
        }
        return $order;
    }

    public function scopeOrderToEntrepreneur($order, $entrepreneurId) {
        $order['products'] = $this->getProductsForEntrepreneur($order['products'], $entrepreneurId);
        $order['employer_total'] = array_reduce(
            $order['products'],
            static fn($total, $product) => $total + ((float) ($product['price'] ?? 0) * (int) ($product['quantity'] ?? 0)),
            0
        );
        return $order;
    }

    public function hasEntrepreneurProducts($orderId, $entrepreneurId) {
        $stmt = $this->pdo->prepare("SELECT products FROM {$this->table} WHERE id = ?");
        $stmt->execute([$orderId]);
        $products = $stmt->fetchColumn();
        return $products !== false
            && count($this->getProductsForEntrepreneur($products, $entrepreneurId)) > 0;
    }

    public function create($data) {
        $stmt = $this->pdo->prepare("
            INSERT INTO {$this->table} (user_id, products, total, shipping_address, payment_method, status) 
            VALUES (?, ?, ?, ?, ?, 'pending')
        ");
        return $stmt->execute([
            $data['user_id'],
            json_encode($data['products']),
            $data['total'],
            $data['shipping_address'],
            $data['payment_method'] ?? 'Efectivo contra entrega'
        ]);
    }

    public function updateStatus($id, $status) {
        $stmt = $this->pdo->prepare("UPDATE {$this->table} SET status = ? WHERE id = ?");
        return $stmt->execute([$status, $id]);
    }

    public function commitStockAndUpdateStatus($order, $status) {
        $this->pdo->beginTransaction();
        try {
            if (!(int) $order['stock_committed']) {
                foreach ($order['products'] as $item) {
                    $stmt = $this->pdo->prepare('SELECT stock FROM products WHERE id = ? FOR UPDATE');
                    $stmt->execute([$item['product_id']]);
                    $stock = $stmt->fetchColumn();
                    if ($stock === false || (int) $stock < (int) $item['quantity']) {
                        throw new InvalidArgumentException("Stock insuficiente para {$item['name']} al confirmar el pago");
                    }
                    $update = $this->pdo->prepare('UPDATE products SET stock = stock - ? WHERE id = ?');
                    $update->execute([(int) $item['quantity'], $item['product_id']]);
                }
            }
            $stmt = $this->pdo->prepare("UPDATE {$this->table} SET status = ?, stock_committed = 1 WHERE id = ?");
            $stmt->execute([$status, $order['id']]);
            $this->pdo->commit();
            return true;
        } catch (Throwable $error) {
            if ($this->pdo->inTransaction()) $this->pdo->rollBack();
            throw $error;
        }
    }

    public function updatePaymentReceipt($id, $receipt) {
        $stmt = $this->pdo->prepare("UPDATE {$this->table} SET payment_receipt = ? WHERE id = ?");
        return $stmt->execute([$receipt, $id]);
    }

    public function getSalesByMonth($year = null, $entrepreneurId = null) {
        $year = $year ?? date('Y');
        if ($entrepreneurId === null) {
            $stmt = $this->pdo->prepare("
                SELECT
                    MONTH(o.created_at) as month,
                    COUNT(*) as total_orders,
                    SUM(o.total) as total_sales
                FROM {$this->table} o
                WHERE YEAR(o.created_at) = ? AND o.status IN ('paid', 'shipped', 'delivered')
                GROUP BY MONTH(o.created_at)
                ORDER BY month
            ");
            $stmt->execute([$year]);
            return $stmt->fetchAll();
        }

        $stmt = $this->pdo->prepare("
            SELECT MONTH(o.created_at) AS month, o.total, o.products
            FROM {$this->table} o
            WHERE YEAR(o.created_at) = ? AND o.status IN ('paid', 'shipped', 'delivered')
        ");
        $stmt->execute([$year]);
        $monthlySales = [];
        foreach ($stmt->fetchAll() as $order) {
            if (!$this->getProductsForEntrepreneur($order['products'], $entrepreneurId)) continue;
            $month = (int) $order['month'];
            if (!isset($monthlySales[$month])) {
                $monthlySales[$month] = [
                    'month' => $month,
                    'total_orders' => 0,
                    'total_sales_cents' => 0
                ];
            }
            $monthlySales[$month]['total_orders']++;
            $monthlySales[$month]['total_sales_cents'] += $this->moneyToCents($order['total']);
        }

        ksort($monthlySales);
        foreach ($monthlySales as &$month) {
            $month['total_sales'] = $this->centsToMoney($month['total_sales_cents']);
            unset($month['total_sales_cents']);
        }
        return array_values($monthlySales);
    }

    public function getSalesByEntrepreneur($year = null) {
        $year = $year ?? date('Y');
        $stmt = $this->pdo->prepare("
            SELECT o.id, o.total, o.products
            FROM {$this->table} o
            WHERE o.status IN ('paid', 'shipped', 'delivered') AND YEAR(o.created_at) = ?
        ");
        $stmt->execute([$year]);
        $orders = $stmt->fetchAll();

        $usersStmt = $this->pdo->query("SELECT id, name FROM users");
        $users = [];
        foreach ($usersStmt->fetchAll() as $user) $users[(int) $user['id']] = $user['name'];

        $sales = [];
        foreach ($orders as $order) {
            foreach ($this->decodeProducts($order['products']) as $product) {
                if (!is_array($product)) continue;
                $entrepreneurId = (int) ($product['entrepreneur_id'] ?? 0);
                if (!$entrepreneurId || !isset($users[$entrepreneurId])) continue;
                if (!isset($sales[$entrepreneurId])) {
                    $sales[$entrepreneurId] = [
                        'entrepreneur_id' => $entrepreneurId,
                        'entrepreneur_name' => $users[$entrepreneurId],
                        'order_ids' => [],
                        'total_sales_cents' => 0
                    ];
                }
                $sales[$entrepreneurId]['order_ids'][$order['id']] = true;
                $sales[$entrepreneurId]['total_sales_cents'] += $this->moneyToCents($order['total']);
            }
        }

        foreach ($sales as &$seller) {
            $seller['total_orders'] = count($seller['order_ids']);
            $seller['total_sales'] = $this->centsToMoney($seller['total_sales_cents']);
            unset($seller['order_ids'], $seller['total_sales_cents']);
        }
        usort($sales, static fn($a, $b) => (float) $b['total_sales'] <=> (float) $a['total_sales']);
        return $sales;
    }

    public function getTotalSales($year = null, $entrepreneurId = null) {
        $year = $year ?? date('Y');
        if ($entrepreneurId !== null) {
            $stmt = $this->pdo->prepare("
                SELECT id, status, products
                FROM {$this->table}
                WHERE YEAR(created_at) = ?
            ");
            $stmt->execute([$year]);
            $totalOrders = 0;
            $paidOrders = 0;
            $totalSalesCents = 0;
            foreach ($stmt->fetchAll() as $order) {
                $products = $this->getProductsForEntrepreneur($order['products'], $entrepreneurId);
                if (!$products) continue;
                $totalOrders++;
                if (!in_array($order['status'], ['paid', 'shipped', 'delivered'], true)) continue;
                $paidOrders++;
                foreach ($products as $product) {
                    $itemCents = $this->moneyToCents($product['price'] ?? 0);
                    $totalSalesCents += $itemCents * (int) ($product['quantity'] ?? 0);
                }
            }
            return [
                'total_sales' => $this->centsToMoney($totalSalesCents),
                'total_orders' => $totalOrders,
                'paid_orders' => $paidOrders
            ];
        }
        $sql = "
            SELECT
                COALESCE(SUM(CASE WHEN status IN ('paid', 'shipped', 'delivered') THEN total ELSE 0 END), 0) AS total_sales,
                COUNT(*) AS total_orders,
                SUM(status IN ('paid', 'shipped', 'delivered')) AS paid_orders
            FROM {$this->table}
                WHERE YEAR(created_at) = ?";
        $stmt = $this->pdo->prepare($sql);
        $stmt->execute([$year]);
        return $stmt->fetch();
    }

    public function getSalesByEmployer($year, $entrepreneurId) {
        $stmt = $this->pdo->prepare("SELECT name FROM users WHERE id = ?");
        $stmt->execute([$entrepreneurId]);
        $entrepreneurName = $stmt->fetchColumn();
        if ($entrepreneurName === false) return [];

        $totals = $this->getTotalSales($year, $entrepreneurId);
        return [[
            'entrepreneur_id' => $entrepreneurId,
            'entrepreneur_name' => $entrepreneurName,
            'total_orders' => $totals['total_orders'],
            'total_sales' => $totals['total_sales']
        ]];
    }

    public function getStatusSummary($entrepreneurId = null) {
        if ($entrepreneurId === null) {
            $stmt = $this->pdo->query("SELECT status, COUNT(*) AS total FROM {$this->table} GROUP BY status");
            $summary = [];
            foreach ($stmt->fetchAll() as $row) $summary[$row['status']] = (int) $row['total'];
            return $summary;
        }

        $stmt = $this->pdo->query("SELECT status, products FROM {$this->table}");
        $summary = [];
        foreach ($stmt->fetchAll() as $order) {
            if (!$this->getProductsForEntrepreneur($order['products'], $entrepreneurId)) continue;
            $summary[$order['status']] = ($summary[$order['status']] ?? 0) + 1;
        }
        return $summary;
    }
}
?>