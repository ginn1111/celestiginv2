# Selfies are analyzed on the device; only Color Samples reach the server

Users find their Season from a selfie, with the Quiz as an alternative for anyone who doesn't want to use a photo. The browser finds the face and takes a Color Sample (skin, hair, eyes). Only that sample goes to the API, which scores the Season with fixed, testable rules. We rejected sending the photo to an AI vision model on the server: face photos are sensitive personal data, results would change from run to run, and the reasoning can't be tested. We also rejected a hybrid of both, which still uploads photos and means two systems to maintain. This replaces the "no photo analysis" non-goal in `docs/plans/2026-12-27-personal-color-design.md`.

## Consequences

- Accuracy depends on rules we tune ourselves. Overrides are the signal for retuning.
- No face image is ever stored or sent to an LLM provider, so no image-consent or deletion workflow is needed.
