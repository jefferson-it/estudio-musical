import ExpoModulesCore
import Foundation
import PDFKit
import UIKit

public final class StudioPdfModule: Module {
  public func definition() -> ModuleDefinition {
    Name("StudioPdf")

    AsyncFunction("pageCount") { (uri: String) in
      return try Self.open(uri).pageCount
    }

    AsyncFunction("renderPage") { (uri: String, pageNumber: Int, width: Int) -> [String: Any] in
      let document = try Self.open(uri)
      guard pageNumber > 0, let page = document.page(at: pageNumber - 1) else {
        throw Self.failure("Página fora do documento.")
      }
      var bounds = page.bounds(for: .cropBox)
      if page.rotation % 180 != 0 {
        bounds.size = CGSize(width: bounds.height, height: bounds.width)
      }
      guard bounds.width > 0, bounds.height > 0 else {
        throw Self.failure("Dimensões da página inválidas.")
      }
      let scale = min(CGFloat(max(1, min(width, 2048))) / bounds.width, 2048 / bounds.height)
      let image = page.thumbnail(
        of: CGSize(width: max(1, floor(bounds.width * scale)), height: max(1, floor(bounds.height * scale))),
        for: .cropBox
      )
      guard let contents = image.jpegData(compressionQuality: 0.92), let raster = image.cgImage else {
        throw Self.failure("Não foi possível rasterizar a página.")
      }
      let file = FileManager.default.temporaryDirectory.appendingPathComponent("studio-pdf-page-\(UUID().uuidString).jpg")
      try contents.write(to: file, options: .atomic)
      return ["uri": file.absoluteString, "width": raster.width, "height": raster.height]
    }
  }

  private static func open(_ source: String) throws -> PDFDocument {
    guard let url = URL(string: source), url.isFileURL,
          let document = PDFDocument(url: url), !document.isLocked else {
      throw failure("O PDF não pôde ser aberto ou está bloqueado.")
    }
    return document
  }

  private static func failure(_ message: String) -> NSError {
    NSError(domain: "StudioPdf", code: 1, userInfo: [NSLocalizedDescriptionKey: message])
  }
}
