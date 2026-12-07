package vn.runway.store.model;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "order_returns")
public class OrderReturn {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  public Long id;

  @Column(nullable = false, unique = true)
  public Long orderId;

  @Column(nullable = false, length = 500)
  public String reason;

  @Column(length = 500)
  public String reviewNote;

  @Column(nullable = false, length = 24)
  public String status = "REQUESTED";

  @Column(nullable = false)
  public long refundAmount;

  @Column(nullable = false)
  public Instant requestedAt = Instant.now();

  @Column(nullable = false)
  public Instant updatedAt = requestedAt;

  public Instant refundedAt;
}
