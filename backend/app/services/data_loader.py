import json
from pathlib import Path

from pydantic import TypeAdapter

from backend.app.models.schemas import Line, Station


def load_data(data_dir: Path) -> tuple[list[Station], dict[Line, list[list[str]]]]:
    stations = TypeAdapter(list[Station]).validate_json(
        (data_dir / "stations.json").read_text(encoding="utf-8")
    )
    paths = TypeAdapter(dict[Line, list[list[str]]]).validate_python(
        json.loads((data_dir / "connections.json").read_text(encoding="utf-8"))
    )
    return stations, paths
