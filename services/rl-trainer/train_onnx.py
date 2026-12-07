"""AlphaZero-Lite Policy-Value Network trainer exporting ONNX for Caro 15x15."""
import argparse
from pathlib import Path
import torch
import torch.nn as nn

BOARD_SIZE = 15
TOTAL_CELLS = BOARD_SIZE * BOARD_SIZE


class CaroPolicyValueNet(nn.Module):
    """3-plane input: [own_stones, opp_stones, turn_plane] -> (policy_logits[225], value[1])."""

    def __init__(self, channels: int = 32) -> None:
        super().__init__()
        self.trunk = nn.Sequential(
            nn.Conv2d(3, channels, kernel_size=3, padding=1),
            nn.BatchNorm2d(channels),
            nn.ReLU(),
            nn.Conv2d(channels, channels, kernel_size=3, padding=1),
            nn.BatchNorm2d(channels),
            nn.ReLU(),
        )
        self.policy_head = nn.Sequential(
            nn.Conv2d(channels, 2, kernel_size=1),
            nn.ReLU(),
            nn.Flatten(),
            nn.Linear(2 * TOTAL_CELLS, TOTAL_CELLS),
        )
        self.value_head = nn.Sequential(
            nn.Conv2d(channels, 1, kernel_size=1),
            nn.ReLU(),
            nn.Flatten(),
            nn.Linear(TOTAL_CELLS, 64),
            nn.ReLU(),
            nn.Linear(64, 1),
            nn.Tanh(),
        )

    def forward(self, x: torch.Tensor) -> tuple[torch.Tensor, torch.Tensor]:
        feat = self.trunk(x)
        return self.policy_head(feat), self.value_head(feat)


def export_onnx(output_path: Path) -> None:
    output_path.parent.mkdir(parents=True, exist_ok=True)
    model = CaroPolicyValueNet().eval()
    dummy_input = torch.zeros(1, 3, BOARD_SIZE, BOARD_SIZE, dtype=torch.float32)
    torch.onnx.export(
        model,
        dummy_input,
        str(output_path),
        input_names=["board_planes"],
        output_names=["policy_logits", "value"],
        dynamic_axes={"board_planes": {0: "batch"}},
        opset_version=17,
    )
    print(f"[rl-trainer] Exported ONNX policy-value model -> {output_path}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", default="/models/caro15_v1.onnx")
    args = parser.parse_args()
    export_onnx(Path(args.output))
