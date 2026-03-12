import { DetectFacesCommand, RekognitionClient } from "@aws-sdk/client-rekognition";

class NoopVerificationService {
  async verify() {
    return {
      status: "unavailable",
      provider: "none",
      note: "Verification provider is not configured.",
    };
  }
}

class AwsRekognitionVerificationService {
  constructor(env) {
    this.client = new RekognitionClient({
      region: env.awsRegion,
      credentials:
        env.awsAccessKeyId && env.awsSecretAccessKey
          ? {
              accessKeyId: env.awsAccessKeyId,
              secretAccessKey: env.awsSecretAccessKey,
            }
          : undefined,
    });
  }

  async verify({ fileUrl, selectedGender }) {
    if (!["male", "female"].includes(selectedGender)) {
      return {
        status: "unavailable",
        provider: "aws-rekognition",
        note: "Auto-verification only supports male or female selections.",
      };
    }

    const response = await fetch(fileUrl);
    if (!response.ok) {
      return {
        status: "unavailable",
        provider: "aws-rekognition",
        note: "Could not download selfie from Telegram.",
      };
    }

    const bytes = Buffer.from(await response.arrayBuffer());
    const command = new DetectFacesCommand({
      Image: { Bytes: bytes },
      Attributes: ["ALL"],
    });

    const result = await this.client.send(command);
    const firstFace = result.FaceDetails?.[0];

    if (!firstFace?.Gender?.Value) {
      return {
        status: "rejected",
        provider: "aws-rekognition",
        note: "No face detected in the selfie.",
      };
    }

    const detectedGender = firstFace.Gender.Value.toLowerCase();
    const confidence = Math.round(firstFace.Gender.Confidence ?? 0);

    if (confidence < 85) {
      return {
        status: "pending",
        provider: "aws-rekognition",
        confidence,
        note: "Confidence is too low for auto-verification.",
      };
    }

    return {
      status: detectedGender === selectedGender ? "verified" : "rejected",
      provider: "aws-rekognition",
      confidence,
      detectedGender,
      note: detectedGender === selectedGender ? "Gender verified." : "Selected gender does not match the detection.",
    };
  }
}

export const createVerificationService = (env) =>
  env.verificationProvider === "aws-rekognition" ? new AwsRekognitionVerificationService(env) : new NoopVerificationService();

