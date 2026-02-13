<?php
/**
 * Medicine Model
 * Handles medicine tracking and expiry alerts
 */

require_once __DIR__ . '/../config/database.php';

class Medicine {
    private $conn;
    private $table = 'medicines';

    public $id;
    public $user_id;
    public $medicine_name;
    public $expiry_date;
    public $usage;
    public $qr_data;
    public $scanned_at;

    public function __construct() {
        $database = new Database();
        $this->conn = $database->getConnection();
    }

    /**
     * Save scanned medicine
     */
    public function saveMedicine($user_id, $medicine_name, $expiry_date, $usage, $qr_data = null) {
        try {
            // Validate inputs
            if (empty($medicine_name) || empty($expiry_date) || empty($user_id)) {
                return [
                    'success' => false,
                    'error' => 'Medicine name, expiry date, and user ID are required'
                ];
            }

            // Validate date format (YYYY-MM-DD)
            $date_check = DateTime::createFromFormat('Y-m-d', $expiry_date);
            if (!$date_check || $date_check->format('Y-m-d') !== $expiry_date) {
                return [
                    'success' => false,
                    'error' => 'Invalid expiry date format. Use YYYY-MM-DD'
                ];
            }

            $query = "INSERT INTO {$this->table} 
                     (user_id, medicine_name, expiry_date, usage_text, qr_data)
                     VALUES (:user_id, :medicine_name, :expiry_date, :usage, :qr_data)";

            $stmt = $this->conn->prepare($query);

            $stmt->bindParam(':user_id', $user_id, PDO::PARAM_INT);
            $stmt->bindParam(':medicine_name', $medicine_name, PDO::PARAM_STR);
            $stmt->bindParam(':expiry_date', $expiry_date, PDO::PARAM_STR);
            $stmt->bindParam(':usage', $usage, PDO::PARAM_STR);
            $stmt->bindParam(':qr_data', $qr_data, PDO::PARAM_STR);

            if ($stmt->execute()) {
                return [
                    'success' => true,
                    'message' => 'Medicine saved successfully',
                    'medicine_id' => $this->conn->lastInsertId()
                ];
            } else {
                return [
                    'success' => false,
                    'error' => 'Failed to save medicine'
                ];
            }
        } catch (PDOException $e) {
            error_log("Save medicine error: " . $e->getMessage());
            return [
                'success' => false,
                'error' => 'Database error: ' . $e->getMessage()
            ];
        }
    }

    /**
     * Get medicines for a user with expiry status
     */
    public function getUserMedicines($user_id) {
        try {
            $query = "SELECT id, medicine_name, expiry_date, usage_text as usage, qr_data, scanned_at,
                     DATEDIFF(expiry_date, CURDATE()) as days_until_expiry,
                     CASE 
                        WHEN DATEDIFF(expiry_date, CURDATE()) < 0 THEN 'EXPIRED'
                        WHEN DATEDIFF(expiry_date, CURDATE()) <= 7 THEN 'EXPIRING_SOON'
                        WHEN DATEDIFF(expiry_date, CURDATE()) <= 30 THEN 'UPCOMING'
                        ELSE 'VALID'
                     END as status
                     FROM {$this->table}
                     WHERE user_id = :user_id
                     ORDER BY expiry_date ASC";

            $stmt = $this->conn->prepare($query);
            $stmt->bindParam(':user_id', $user_id, PDO::PARAM_INT);
            $stmt->execute();

            return [
                'success' => true,
                'medicines' => $stmt->fetchAll(PDO::FETCH_ASSOC),
                'total' => $stmt->rowCount()
            ];
        } catch (PDOException $e) {
            error_log("Get medicines error: " . $e->getMessage());
            return [
                'success' => false,
                'error' => $e->getMessage()
            ];
        }
    }

    /**
     * Get expiry alerts (expired or expiring soon)
     */
    public function getExpiryAlerts($user_id) {
        try {
            $query = "SELECT id, medicine_name, expiry_date, usage_text as usage, qr_data,
                     DATEDIFF(expiry_date, CURDATE()) as days_until_expiry,
                     CASE 
                        WHEN DATEDIFF(expiry_date, CURDATE()) < 0 THEN 'EXPIRED'
                        WHEN DATEDIFF(expiry_date, CURDATE()) <= 7 THEN 'EXPIRING_SOON'
                     END as alert_type
                     FROM {$this->table}
                     WHERE user_id = :user_id
                     AND (DATEDIFF(expiry_date, CURDATE()) <= 7
                          OR DATEDIFF(expiry_date, CURDATE()) < 0)
                     ORDER BY expiry_date ASC";

            $stmt = $this->conn->prepare($query);
            $stmt->bindParam(':user_id', $user_id, PDO::PARAM_INT);
            $stmt->execute();

            return [
                'success' => true,
                'alerts' => $stmt->fetchAll(PDO::FETCH_ASSOC),
                'count' => $stmt->rowCount()
            ];
        } catch (PDOException $e) {
            error_log("Get expiry alerts error: " . $e->getMessage());
            return [
                'success' => false,
                'error' => $e->getMessage()
            ];
        }
    }

    /**
     * Delete medicine
     */
    public function deleteMedicine($id, $user_id) {
        try {
            $query = "DELETE FROM {$this->table} 
                     WHERE id = :id AND user_id = :user_id";

            $stmt = $this->conn->prepare($query);
            $stmt->bindParam(':id', $id, PDO::PARAM_INT);
            $stmt->bindParam(':user_id', $user_id, PDO::PARAM_INT);

            if ($stmt->execute()) {
                return [
                    'success' => true,
                    'message' => 'Medicine deleted successfully'
                ];
            } else {
                return [
                    'success' => false,
                    'error' => 'Failed to delete medicine'
                ];
            }
        } catch (PDOException $e) {
            error_log("Delete medicine error: " . $e->getMessage());
            return [
                'success' => false,
                'error' => $e->getMessage()
            ];
        }
    }
}
