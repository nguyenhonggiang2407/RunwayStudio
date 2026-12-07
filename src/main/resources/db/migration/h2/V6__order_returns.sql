CREATE TABLE order_returns (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  order_id BIGINT NOT NULL UNIQUE,
  reason VARCHAR(500) NOT NULL,
  review_note VARCHAR(500),
  status VARCHAR(24) NOT NULL,
  refund_amount BIGINT NOT NULL CHECK (refund_amount >= 0),
  requested_at TIMESTAMP(6) WITH TIME ZONE NOT NULL,
  updated_at TIMESTAMP(6) WITH TIME ZONE NOT NULL,
  refunded_at TIMESTAMP(6) WITH TIME ZONE,
  FOREIGN KEY (order_id) REFERENCES shop_orders(id),
  CHECK (status IN ('REQUESTED','APPROVED','REJECTED','RECEIVED','REFUND_SIMULATED')),
  CHECK ((status = 'REFUND_SIMULATED' AND refunded_at IS NOT NULL) OR (status <> 'REFUND_SIMULATED' AND refunded_at IS NULL))
);
CREATE INDEX ix_order_returns_status ON order_returns(status, requested_at);
CREATE TABLE return_events (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  return_id BIGINT NOT NULL,
  actor_id BIGINT NOT NULL,
  action VARCHAR(24) NOT NULL,
  status VARCHAR(24) NOT NULL,
  note VARCHAR(500) NOT NULL,
  created_at TIMESTAMP(6) WITH TIME ZONE NOT NULL,
  UNIQUE (return_id, action),
  FOREIGN KEY (return_id) REFERENCES order_returns(id),
  FOREIGN KEY (actor_id) REFERENCES accounts(id)
);
