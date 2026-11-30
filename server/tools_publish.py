import importlib.util
from pathlib import Path


def publish_endpoint(url):
    source = Path(__file__).resolve().parents[1] / 'tools/publish_pages.py'
    spec = importlib.util.spec_from_file_location('ktx_pages_publisher', source)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module.publish(api_url=url)
