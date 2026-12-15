<?php
class ArtisanRegistry {
    private $pdo;

    public function __construct($pdo) {
        $this->pdo = $pdo;
    }

    public function getAll() {
        $stmt = $this->pdo->query(
            "SELECT r.id, r.full_name, r.created_at, r.claimed_at, u.name AS account_name
             FROM artisan_registry r
             LEFT JOIN users u ON u.id = r.claimed_user_id
             ORDER BY r.created_at DESC"
        );
        return $stmt->fetchAll();
    }

    public function create($fullName, $curpHash, $createdBy) {
        $stmt = $this->pdo->prepare(
            'INSERT INTO artisan_registry (full_name, curp_hash, created_by) VALUES (?, ?, ?)'
        );
        return $stmt->execute([$fullName, $curpHash, $createdBy]);
    }

    public function findAvailableByHash($curpHash) {
        $stmt = $this->pdo->prepare(
            'SELECT id, full_name FROM artisan_registry WHERE curp_hash = ? AND claimed_at IS NULL FOR UPDATE'
        );
        $stmt->execute([$curpHash]);
        return $stmt->fetch();
    }

    public function claim($id, $userId) {
        $stmt = $this->pdo->prepare(
            'UPDATE artisan_registry SET claimed_user_id = ?, claimed_at = CURRENT_TIMESTAMP WHERE id = ? AND claimed_at IS NULL'
        );
        $stmt->execute([$userId, $id]);
        return $stmt->rowCount() === 1;
    }

    public function deleteUnclaimed($id) {
        $stmt = $this->pdo->prepare(
            'DELETE FROM artisan_registry WHERE id = ? AND claimed_at IS NULL'
        );
        $stmt->execute([$id]);
        return $stmt->rowCount() === 1;
    }
}
?>
