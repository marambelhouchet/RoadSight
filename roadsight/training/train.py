"""Entraînement + export ONNX.
ATTENTION licence : Ultralytics YOLO est sous AGPL-3.0. Vérifier avant diffusion publique
(alternatives permissives : YOLOX, RT-DETR Apache-2.0, etc.)."""
from ultralytics import YOLO

model = YOLO("yolov8n.pt")                        # version nano pour mobile
model.train(data="data.yaml", epochs=100, imgsz=640, batch=16,
            hsv_v=0.4, degrees=3, blur=0.01, project="runs", name="roadsight")
metrics = model.val(split="test")
print("mAP@0.5 :", metrics.box.map50)             # cible recette : >= 0.60 (nids-de-poule)
model.export(format="onnx", imgsz=640, opset=12, simplify=True)
# Copier runs/roadsight/weights/best.onnx vers frontend/models/roadsight.onnx
