// Cuts the captain out of a painting for the crew portrait in the cards' footer:
//   swift tools/portrait.swift <painting> <out.png>
// Head and shoulders on a transparent 560 × 512 canvas, using macOS Vision (the
// foreground mask, macOS 14+, and the face for the framing). Exits with 1 when
// there's no subject to cut out; the footer then has no portrait.
// Used by tools/render-cards.ts.
import AppKit
import CoreImage
import Vision

let args = CommandLine.arguments
guard args.count == 3, #available(macOS 14.0, *),
	let img = NSImage(contentsOfFile: args[1]),
	let cg = img.cgImage(forProposedRect: nil, context: nil, hints: nil)
else { exit(1) }

let faces = VNDetectFaceRectanglesRequest()
let person = VNGeneratePersonSegmentationRequest()
person.qualityLevel = .accurate
person.outputPixelFormat = kCVPixelFormatType_OneComponent8
let subject = VNGenerateForegroundInstanceMaskRequest()
let handler = VNImageRequestHandler(cgImage: cg)
try? handler.perform([faces])
let face = (faces.results ?? []).max(by: { $0.boundingBox.height < $1.boundingBox.height })?.boundingBox

let source = CIImage(cgImage: cg)
let (w, h) = (source.extent.width, source.extent.height)

// the subject under the face; the person mask when there's no such subject
var mask: CIImage?
try? handler.perform([subject])
if let hit = subject.results?.first, !hit.allInstances.isEmpty {
	if let buffer = try? hit.generateScaledMaskForImage(forInstances: hit.allInstances, from: handler) {
		mask = CIImage(cvPixelBuffer: buffer)
	}
}
if mask == nil {
	try? handler.perform([person])
	if let buffer = person.results?.first?.pixelBuffer { mask = CIImage(cvPixelBuffer: buffer) }
}
guard var cut = mask else { exit(1) }
cut = cut.transformed(
	by: CGAffineTransform(scaleX: w / cut.extent.width, y: h / cut.extent.height))

/// The subject's box, and the middle of its head, from the mask itself.
func outline(_ mask: CIImage) -> (top: CGFloat, height: CGFloat, headX: CGFloat)? {
	let (cols, rows) = (100, Int(100 * h / w))
	var px = [UInt8](repeating: 0, count: cols * rows * 4)
	let small = mask.transformed(by: CGAffineTransform(scaleX: CGFloat(cols) / w, y: CGFloat(rows) / h))
	CIContext(options: [.workingColorSpace: NSNull()]).render(
		small, toBitmap: &px, rowBytes: cols * 4,
		bounds: CGRect(x: 0, y: 0, width: cols, height: rows), format: .RGBA8, colorSpace: nil)
	let filled = (0..<rows).map { y in (0..<cols).filter { px[(y * cols + $0) * 4] > 127 } }
	guard let first = filled.firstIndex(where: { $0.count > 3 }),
		let last = filled.lastIndex(where: { $0.count > 3 })
	else { return nil }
	let head = filled[first...(first + (last - first) / 5)].flatMap { $0 }
	let unit = h / CGFloat(rows)
	return (
		h - CGFloat(first) * unit, CGFloat(last - first) * unit,
		CGFloat(head.reduce(0, +)) / CGFloat(head.count) * w / CGFloat(cols)
	)
}

// the frame: from a little above the hair down to the chest. A cartoon face that
// Vision doesn't recognise is framed by the subject's outline instead.
let (outW, outH): (CGFloat, CGFloat) = (560, 512)
let tall: CGFloat
let top: CGFloat
let midX: CGFloat
if let face {
	tall = face.height * h * 2.75
	top = min(h, face.maxY * h + face.height * h * 0.55)
	midX = face.midX * w
} else if let shape = outline(cut) {
	tall = min(shape.height * 0.8, w * outH / outW)
	top = min(h, shape.top + tall * 0.03)
	midX = shape.headX
} else {
	exit(1)
}
let frame = CGRect(x: midX - tall * outW / outH / 2, y: top - tall, width: tall * outW / outH, height: tall)
let masked = source.applyingFilter(
	"CIBlendWithMask",
	parameters: [
		kCIInputBackgroundImageKey: CIImage(color: .clear).cropped(to: source.extent),
		kCIInputMaskImageKey: cut,
	])
let k = outH / tall
let placed = masked.cropped(to: frame)
	.transformed(by: CGAffineTransform(translationX: -frame.minX, y: -frame.minY))
	.transformed(by: CGAffineTransform(scaleX: k, y: k))
let canvas = CGRect(x: 0, y: 0, width: outW, height: outH)
guard let out = CIContext().createCGImage(placed, from: canvas),
	let png = NSBitmapImageRep(cgImage: out).representation(using: .png, properties: [:])
else { exit(1) }
try png.write(to: URL(fileURLWithPath: args[2]))
