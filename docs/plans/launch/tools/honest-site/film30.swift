// Writes the frames that record.mjs took (60 a second) as a film of 30 a second, like the films it replaces: every
// frame gets twice the data, so small letters stay clean in a file of the same size. Two passes where the Mac can.
//   swiftc -O film30.swift -o film30 && ./film30 <framesDir> <out.mp4> 60 <width> <height> <bitrate>
import AVFoundation
import CoreGraphics
import Foundation
import ImageIO

let args = CommandLine.arguments
guard args.count >= 3 else { print("usage: mp4 framesDir out.mp4 [fps] [w] [h] [bitrate]"); exit(1) }
let dir = URL(fileURLWithPath: args[1])
let out = URL(fileURLWithPath: args[2])
let fps = Int32((args.count > 3 ? Int(args[3])! : 60) / 2)
let width = args.count > 4 ? Int(args[4])! : 1920
let height = args.count > 5 ? Int(args[5])! : 1080
let bitrate = args.count > 6 ? Int(args[6])! : 12_000_000

let files = try FileManager.default.contentsOfDirectory(atPath: dir.path)
    .filter { $0.hasSuffix(".jpg") || $0.hasSuffix(".png") }
    .sorted().enumerated().filter { $0.offset % 2 == 0 }.map { $0.element }
try? FileManager.default.removeItem(at: out)
let writer = try AVAssetWriter(outputURL: out, fileType: .mp4)
let settings: [String: Any] = [
    AVVideoCodecKey: AVVideoCodecType.h264,
    AVVideoWidthKey: width,
    AVVideoHeightKey: height,
    AVVideoCompressionPropertiesKey: [
        AVVideoAverageBitRateKey: bitrate,
        AVVideoProfileLevelKey: AVVideoProfileLevelH264HighAutoLevel,
        AVVideoMaxKeyFrameIntervalKey: Int(fps) * 10,
    ],
]
let input = AVAssetWriterInput(mediaType: .video, outputSettings: settings)
input.expectsMediaDataInRealTime = false
input.performsMultiPassEncodingIfSupported = true
let adaptor = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput: input, sourcePixelBufferAttributes: [
    kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32ARGB,
    kCVPixelBufferWidthKey as String: width,
    kCVPixelBufferHeightKey as String: height,
])
writer.shouldOptimizeForNetworkUse = true   // a page can start it before all of it has come
writer.add(input)
writer.startWriting()
writer.startSession(atSourceTime: .zero)
let space = CGColorSpaceCreateDeviceRGB()
func write(_ i: Int) {
    let name = files[i]
    autoreleasepool {
        let url = dir.appendingPathComponent(name)
        guard let src = CGImageSourceCreateWithURL(url as CFURL, nil),
              let image = CGImageSourceCreateImageAtIndex(src, 0, nil) else { return }
        while !input.isReadyForMoreMediaData { usleep(2000) }
        var buffer: CVPixelBuffer?
        CVPixelBufferPoolCreatePixelBuffer(nil, adaptor.pixelBufferPool!, &buffer)
        guard let pb = buffer else { return }
        CVPixelBufferLockBaseAddress(pb, [])
        let ctx = CGContext(data: CVPixelBufferGetBaseAddress(pb), width: width, height: height, bitsPerComponent: 8,
                            bytesPerRow: CVPixelBufferGetBytesPerRow(pb), space: space,
                            bitmapInfo: CGImageAlphaInfo.noneSkipFirst.rawValue)!
        ctx.interpolationQuality = .high
        ctx.draw(image, in: CGRect(x: 0, y: 0, width: width, height: height))
        CVPixelBufferUnlockBaseAddress(pb, [])
        adaptor.append(pb, withPresentationTime: CMTime(value: CMTimeValue(i), timescale: fps))
    }
}
let done = DispatchSemaphore(value: 0)
var passes = 0
input.respondToEachPassDescription(on: DispatchQueue(label: "film")) {
    guard let pass = input.currentPassDescription else {
        input.markAsFinished()
        writer.finishWriting { done.signal() }
        return
    }
    passes += 1
    for i in files.indices {
        let t = CMTime(value: CMTimeValue(i), timescale: fps)
        if pass.sourceTimeRanges.contains(where: { $0.timeRangeValue.containsTime(t) }) { write(i) }
    }
    input.markCurrentPassAsFinished()
}
done.wait()
if writer.status != .completed { print("failed:", writer.error as Any); exit(2) }
let size = (try? FileManager.default.attributesOfItem(atPath: out.path)[.size] as? Int) ?? 0
print("wrote", out.lastPathComponent, files.count, "frames at", fps, "a second,", passes, "passes,", size / 1024, "KB")
