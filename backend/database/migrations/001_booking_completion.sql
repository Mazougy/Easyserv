-- For a legacy EasyServ database with the original three booking statuses.
-- Fresh installations already include the new status in schema.sql.
ALTER TABLE bookings
    MODIFY COLUMN status ENUM('pending', 'accepted', 'rejected', 'completed')
    NOT NULL DEFAULT 'pending';
