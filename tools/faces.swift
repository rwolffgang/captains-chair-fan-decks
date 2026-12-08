// Prints the largest face in each image, measured with macOS Vision, as
//   <file> <width> <height> <top> <bottom> <centreY> <faceHeight> <centreX>
// with every position a fraction of the image (origin top-left), or
// `<file> none`. Used by tools/fit-faces.ts.
import AppKit
import Vision

for path in CommandLine.arguments.dropFirst() {
	let name = (path as NSString).lastPathComponent
	guard let img = NSImage(contentsOfFile: path),
		let cg = img.cgImage(forProposedRect: nil, context: nil, hints: nil)
	else {
		print("\(name) none")
		continue
	}
	let req = VNDetectFaceRectanglesRequest()
	try? VNImageRequestHandler(cgImage: cg).perform([req])
	let faces = (req.results ?? []).sorted { $0.boundingBox.height > $1.boundingBox.height }
	guard let b = faces.first?.boundingBox else {
		print("\(name) none")
		continue
	}
	print(
		String(
			format: "%@ %d %d %.4f %.4f %.4f %.4f %.4f", name, cg.width, cg.height,
			1 - b.maxY, 1 - b.minY, 1 - b.midY, b.height, b.midX))
}
