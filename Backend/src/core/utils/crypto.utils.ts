import { BinaryToTextEncoding, createHmac, randomBytes, timingSafeEqual } from "crypto";
import { env } from "../../config/env.config";

export function createHmacSHA256Hash(rawValue: string, encoding: BinaryToTextEncoding = "hex") {
    return createHmac("sha256", env.SHA256_KEY).update(rawValue).digest(encoding);
}

export function compareHashes(incomingHash: string, trueHash: string, encoding: BinaryToTextEncoding = "hex") {
    return timingSafeEqual(Buffer.from(incomingHash, encoding), Buffer.from(trueHash, encoding));
}

export function compareRawWithHmacSHA256Hash(
    rawValue: string,
    trueHash: string,
    encoding: BinaryToTextEncoding = "hex",
) {
    const incomingHash = createHmacSHA256Hash(rawValue, encoding);
    return compareHashes(incomingHash, trueHash, encoding);
}

export function createHighEntropyString(bytesSize = 32, encoding: BufferEncoding = "hex") {
    return randomBytes(bytesSize).toString(encoding);
}
