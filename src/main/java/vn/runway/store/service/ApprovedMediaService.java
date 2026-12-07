package vn.runway.store.service;

import java.util.List;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;
import vn.runway.store.web.ApiErrors.BadRequest;

@Service
public class ApprovedMediaService {
  private static final String OWNED_IMAGE = "/media/owned/[a-z0-9-]+\\.svg";
  private static final List<String> OWNED_COVERS =
      List.of(
          "/media/owned/scene-city.svg",
          "/media/owned/scene-weekend.svg",
          "/media/owned/scene-gallery.svg");

  // Retain the constructor signature for existing callers/tests.
  public ApprovedMediaService(com.fasterxml.jackson.databind.ObjectMapper json) {}

  public void validate(String path) {
    if (path == null || !path.matches(OWNED_IMAGE)
        || !new ClassPathResource("static" + path).exists())
      throw new BadRequest("Chỉ dùng hình minh họa nội bộ đã được duyệt cho Runway Studio.");
  }

  public List<String> available() {
    return OWNED_COVERS;
  }
}
