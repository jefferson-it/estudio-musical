package expo.modules.studiopdf

import android.graphics.Bitmap
import android.graphics.Color
import android.graphics.Matrix
import android.graphics.pdf.PdfRenderer
import android.net.Uri
import android.os.ParcelFileDescriptor
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File
import kotlin.math.roundToInt

class StudioPdfModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("StudioPdf")

    AsyncFunction("pageCount") { uri: String ->
      open(uri).use { it.pageCount }
    }

    AsyncFunction("renderPage") { uri: String, pageNumber: Int, width: Int ->
      val cache = requireNotNull(appContext.reactContext).cacheDir
      open(uri).use { document ->
        document.openPage(pageNumber - 1).use { page ->
          val scale = minOf(width.coerceIn(1, 2048).toFloat() / page.width, 2048f / page.height)
          val bitmap = Bitmap.createBitmap(
            (page.width * scale).roundToInt().coerceAtLeast(1),
            (page.height * scale).roundToInt().coerceAtLeast(1),
            Bitmap.Config.ARGB_8888
          )
          try {
            bitmap.eraseColor(Color.WHITE)
            val matrix = Matrix().apply { setScale(scale, scale) }
            page.render(bitmap, null, matrix, PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY)
            val target = File.createTempFile("studio-pdf-page-", ".jpg", cache)
            try {
              target.outputStream().use { output ->
                check(bitmap.compress(Bitmap.CompressFormat.JPEG, 92, output))
              }
              mapOf("uri" to Uri.fromFile(target).toString(), "width" to bitmap.width, "height" to bitmap.height)
            } catch (failure: Exception) {
              target.delete()
              throw failure
            }
          } finally {
            bitmap.recycle()
          }
        }
      }
    }
  }

  private fun open(source: String): PdfRenderer {
    val uri = Uri.parse(source)
    require(uri.scheme == "file")
    val file = File(requireNotNull(uri.path))
    val descriptor = ParcelFileDescriptor.open(file, ParcelFileDescriptor.MODE_READ_ONLY)
    try {
      return PdfRenderer(descriptor)
    } catch (failure: Exception) {
      descriptor.close()
      throw failure
    }
  }
}
