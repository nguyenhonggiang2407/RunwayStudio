package vn.runway.store.service;

import java.util.List;
import java.util.Set;
import java.util.HashSet;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;
import vn.runway.store.web.ApiErrors.BadRequest;

@Service
public class ApprovedMediaService {
  private static final String OWNED_IMAGE = "/media/owned/[a-z0-9-]+\\.svg";
  private static final String ORIGINAL_IMAGE = "/media/original/[a-f0-9]{24}\\.(png|jpg|webp)";
  private final Set<String> originals;
  private static final List<String> ORIGINAL_COVERS =
      List.of(
          "/media/original/50183a72cbfe3056fbabb0dc.webp",
          "/media/original/0fec4316ef2291db71050c83.webp",
          "/media/original/498c3e470b0739761850711d.webp");

  // Retain the constructor signature for existing callers/tests.
  public ApprovedMediaService(tools.jackson.databind.ObjectMapper json) {
    try (var stream = new ClassPathResource("original-photo-manifest.json").getInputStream()) {
      var paths = new HashSet<String>();
      for (var file : json.readTree(stream).path("files")) paths.add(file.path("path").asText());
      originals = Set.copyOf(paths);
    } catch (Exception e) {
      throw new IllegalStateException("Original photo registry is unavailable", e);
    }
  }

  public void validate(String path) {
    if (path == null || !(path.matches(OWNED_IMAGE)
            || path.matches(ORIGINAL_IMAGE) && originals.contains(path))
        || !new ClassPathResource("static" + path).exists())
      throw new BadRequest("Chỉ dùng ảnh trong danh mục Runway đã được duyệt.");
  }

  public List<String> available() {
    return ORIGINAL_COVERS;
  }
}
