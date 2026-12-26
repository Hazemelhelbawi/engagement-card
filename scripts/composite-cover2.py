"""Bake cover.jpeg into the invitation photo slot inside the envelope card (cover2)."""
import os
import subprocess
import sys

import cv2
import imageio_ffmpeg
import numpy as np

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
PHOTO = os.path.join(ROOT, "public", "images", "cover.jpeg")
OUT = os.path.join(ROOT, "public", "video", "cover2.mp4")
TMP_AVI = os.path.join(ROOT, "public", "video", "_cover2_composite.avi")
BACKUP = os.path.join(ROOT, "public", "video", "cover2-source.mp4")

# Relative photo area inside the detected envelope card (tuned on ~8.2s frame)
SLOT_X = 0.12
SLOT_Y = 0.38
SLOT_W = 0.76
SLOT_H = 0.52


def cover_resize(img, tw, th):
    ih, iw = img.shape[:2]
    scale = max(tw / iw, th / ih)
    nw, nh = max(int(round(iw * scale)), tw), max(int(round(ih * scale)), th)
    resized = cv2.resize(img, (nw, nh), interpolation=cv2.INTER_AREA)
    x0 = max((nw - tw) // 2, 0)
    y0 = max((nh - th) // 2, 0)
    return resized[y0 : y0 + th, x0 : x0 + tw]


def detect_envelope_card(frame):
    h, w = frame.shape[:2]
    ox1, ox2 = int(w * 0.22), int(w * 0.78)
    oy1, oy2 = int(h * 0.35), int(h * 0.58)
    roi = frame[oy1:oy2, ox1:ox2]
    if roi.size == 0:
        return None

    gray = cv2.cvtColor(roi, cv2.COLOR_BGR2GRAY)
    _, bw = cv2.threshold(gray, 195, 255, cv2.THRESH_BINARY)
    bw = cv2.morphologyEx(bw, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
    contours, _ = cv2.findContours(bw, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)

    best = None
    best_area = 0.0
    for contour in contours:
        area = cv2.contourArea(contour)
        if area > best_area:
            best_area = area
            best = contour
    if best is None or best_area < 8000:
        return None

    rx, ry, rw, rh = cv2.boundingRect(best)
    if rw > 460 or rh > 360 or rw < 180 or rh < 120:
        return None

    gx, gy = ox1 + rx, oy1 + ry
    px = gx + int(rw * SLOT_X)
    py = gy + int(rh * SLOT_Y)
    pw = max(int(rw * SLOT_W), 2)
    ph = max(int(rh * SLOT_H), 2)
    return {"card": (gx, gy, rw, rh), "photo": (px, py, pw, ph)}


def paste_photo(frame, slot, photo):
    px, py, pw, ph = slot
    x1, y1 = max(px, 0), max(py, 0)
    x2, y2 = min(px + pw, frame.shape[1]), min(py + ph, frame.shape[0])
    if x2 <= x1 or y2 <= y1:
        return frame

    tw, th = x2 - x1, y2 - y1
    fitted = cover_resize(photo, tw, th)
    out = frame.copy()
    out[y1:y2, x1:x2] = fitted
    return out


def main():
    photo = cv2.imread(PHOTO)
    if photo is None:
        sys.exit(f"Missing photo: {PHOTO}")
    if not os.path.isfile(BACKUP):
        sys.exit(f"Missing source video backup: {BACKUP}")

    cap = cv2.VideoCapture(BACKUP)
    fps = cap.get(cv2.CAP_PROP_FPS) or 30
    width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    writer = cv2.VideoWriter(TMP_AVI, cv2.VideoWriter_fourcc(*"MJPG"), fps, (width, height))
    if not writer.isOpened():
        sys.exit("VideoWriter failed")

    last_photo_slot = None
    miss = 0
    painted = 0
    frames = 0
    while True:
        ok, frame = cap.read()
        if not ok:
            break
        t = frames / fps
        det = detect_envelope_card(frame)
        if det is not None:
            last_photo_slot = det["photo"]
            miss = 0
        elif t > 13.5 or miss > 8:
            last_photo_slot = None
            miss = 0
        else:
            miss += 1

        out = frame
        if last_photo_slot is not None and t < 13.5:
            out = paste_photo(frame, last_photo_slot, photo)
            if det is not None:
                painted += 1
        writer.write(out)
        frames += 1

    cap.release()
    writer.release()
    print(f"frames={frames} painted={painted}")

    ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()
    subprocess.check_call(
        [
            ffmpeg,
            "-y",
            "-i",
            TMP_AVI,
            "-c:v",
            "libx264",
            "-pix_fmt",
            "yuv420p",
            "-crf",
            "20",
            "-preset",
            "medium",
            "-movflags",
            "+faststart",
            "-an",
            OUT,
        ]
    )
    if os.path.isfile(TMP_AVI):
        os.remove(TMP_AVI)
    print("wrote", OUT, os.path.getsize(OUT))


if __name__ == "__main__":
    main()