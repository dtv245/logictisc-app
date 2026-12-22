#!/usr/bin/env python3
"""Sinh `src/types/handoff.generated.ts` và bản chụp hợp đồng API từ OpenAPI của backend.

    python3 scripts/generate-handoff-types.py          # cập nhật cả hai file theo backend ở máy
    python3 scripts/generate-handoff-types.py --check  # chỉ so sánh, không ghi; thoát 1 nếu lệch

`--source` nhận URL hoặc đường dẫn file JSON. CI so type với bản chụp trong repo; workflow
`api-contract.yml` so với backend đã deploy.
"""
import argparse
import copy
import json
import re
import sys
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
TARGET = ROOT / "src/types/handoff.generated.ts"
SNAPSHOT = ROOT / "src/tests/fixtures/handoff/openapi.json"
DEFAULT_SOURCE = "http://localhost:8080/v3/api-docs"

# Những điều backend làm nhưng OpenAPI không mô tả.
NULLABLE_TEXT = {"type": ["string", "null"]}
# UpdatePaymentRequest: bỏ trường = giữ nguyên, gửi null = xóa (PaymentCommandPostgresTest).
REQUEST_OVERRIDES = {"UpdatePaymentRequest": {"description": NULLABLE_TEXT, "referenceNumber": NULLABLE_TEXT}}
# Mọi trường của các response này luôn có mặt; những trường liệt kê có thể là null.
ALWAYS_PRESENT_RESPONSES = {"CurrentUserResponse": ("email", "employeeId")}

RESOURCES = {
    "customers": "Customer", "employees": "Employee", "trucks": "Truck", "loads": "Load",
    "trips": "Trip", "invoices": "Invoice", "roles": "Role",
}
PRIMITIVES = {"string": "string", "boolean": "boolean", "integer": "number", "number": "number", "null": "null"}


def load_openapi(source):
    if re.match(r"https?://", source):
        with urllib.request.urlopen(source, timeout=30) as response:
            return json.load(response)
    return json.loads(Path(source).read_text())


def apply_overrides(schemas):
    for name, properties in REQUEST_OVERRIDES.items():
        schemas[name]["properties"].update(copy.deepcopy(properties))
    for name, nullable in ALWAYS_PRESENT_RESPONSES.items():
        schema = schemas[name]
        schema["required"] = list(schema["properties"])
        for field in nullable:
            schema["properties"][field]["nullable"] = True


def render(schema):
    if "$ref" in schema:
        result = schema["$ref"].split("/")[-1]
    elif "enum" in schema:
        result = " | ".join(json.dumps(x) for x in schema["enum"])
    elif "allOf" in schema:
        result = " & ".join(render(x) for x in schema["allOf"])
    elif "oneOf" in schema or "anyOf" in schema:
        result = " | ".join(render(x) for x in schema.get("oneOf", schema.get("anyOf", [])))
    elif isinstance(schema.get("type"), list):
        result = " | ".join(render({**schema, "type": x, "nullable": False}) for x in schema["type"])
    elif schema.get("type") == "array":
        result = f"Array<{render(schema.get('items', {}))}>"
    elif schema.get("type") == "object" or "properties" in schema:
        required = schema.get("required", [])
        fields = [f"{json.dumps(n)}{'' if n in required else '?'}: {render(v)};" for n, v in schema.get("properties", {}).items()]
        additional = schema.get("additionalProperties")
        if additional:
            fields.append(f"[key: string]: {render(additional) if isinstance(additional, dict) else 'unknown'};")
        result = "{ " + " ".join(fields) + " }" if fields else "Record<string, unknown>"
    else:
        result = PRIMITIVES.get(schema.get("type"), "unknown")
    return result + " | null" if schema.get("nullable") and "null" not in result.split(" | ") else result


def mutation_contracts(schemas):
    contracts = {}
    for resource, entity in RESOURCES.items():
        create = schemas[f"Create{entity}Request"]
        update = schemas.get(f"Update{entity}Request", create)
        contracts[resource] = {
            "createFields": [n for n, v in create["properties"].items() if not v.get("deprecated")],
            "updateFields": [n for n, v in update["properties"].items() if not v.get("deprecated")],
            "requiredCreate": create.get("required", []),
            "requiredUpdate": update.get("required", []),
            "versioned": "expectedVersion" in update["properties"],
        }
    return contracts


def slim(api):
    """Phần hợp đồng mà frontend dựa vào: đường dẫn, phương thức và schema."""
    methods = ("get", "post", "put", "patch", "delete")
    return {
        "paths": {path: {m: {} for m in methods if m in item} for path, item in sorted(api["paths"].items())},
        "components": {"schemas": dict(sorted(api["components"]["schemas"].items()))},
    }


def generate(api):
    schemas = copy.deepcopy(api["components"]["schemas"])
    apply_overrides(schemas)
    lines = [f"/** Generated transport catalog: {len(schemas)} schemas. Run scripts/generate-handoff-types.py; do not edit.",
             " * Required/optional follow OAS; optional alone does not prove response non-nullability.",
             " * Semantic notes apply to CurrentUserResponse and metadata clears; runtime validators remain separate. */"]
    for name, schema in schemas.items():
        if not re.fullmatch(r"[A-Za-z_$][\w$]*", name):
            sys.exit(f"Tên schema không dùng làm tên type được: {name}")
        lines.append(f"export type {name} = {render(schema)};")
    lines.append("export const resourceMutationContracts = " + json.dumps(mutation_contracts(schemas), indent=2) + " as const;\n")
    return "\n".join(lines) + "\n"


def split_fields(body):
    """Tách các trường của một object type, bỏ qua dấu `;` nằm trong object lồng nhau."""
    fields, depth, start = [], 0, 0
    for index, char in enumerate(body):
        depth += (char == "{") - (char == "}")
        if char == ";" and depth == 0:
            fields.append(body[start:index].strip())
            start = index + 1
    return fields


def declarations(text):
    """Tên type -> nội dung không phụ thuộc thứ tự trường, vì OpenAPI không giữ thứ tự đó."""
    found = {}
    for name, body in re.findall(r"^export type (\S+) = (.*);$", text, re.M):
        found[name] = sorted(split_fields(body[2:-2])) if body.startswith("{ ") else body
    contracts = json.loads(re.search(r"resourceMutationContracts = (.*) as const;", text, re.S)[1])
    for resource, contract in contracts.items():
        found[f"resourceMutationContracts.{resource}"] = {k: sorted(v) if isinstance(v, list) else v for k, v in contract.items()}
    return found


def operations(api):
    return {f"{method.upper()} {path}": True for path, item in api["paths"].items() for method in item}


def report_drift(old, new):
    groups = {
        "Backend có, repo chưa có": sorted(new.keys() - old.keys()),
        "Repo có, backend không có": sorted(old.keys() - new.keys()),
        "Khác nội dung": sorted(name for name in old.keys() & new.keys() if old[name] != new[name]),
    }
    for title, names in groups.items():
        print(f"{title}: {len(names)}")
        for name in names:
            print(f"  {name}")
    return any(groups.values())


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--source", default=DEFAULT_SOURCE, help=f"URL hoặc file OpenAPI JSON (mặc định {DEFAULT_SOURCE})")
    parser.add_argument("--check", action="store_true", help="chỉ so sánh với hai file trong repo; thoát 1 nếu lệch")
    args = parser.parse_args()
    api = slim(load_openapi(args.source))
    generated = generate(api)
    if not args.check:
        SNAPSHOT.write_text(json.dumps(api, indent=1, ensure_ascii=False) + "\n")
        TARGET.write_text(generated)
        print(f"Đã ghi {TARGET.relative_to(ROOT)} và {SNAPSHOT.relative_to(ROOT)}")
        return
    print("== API")
    drift = report_drift(operations(json.loads(SNAPSHOT.read_text())), operations(api))
    print("== Type")
    drift = report_drift(declarations(TARGET.read_text()), declarations(generated)) or drift
    if drift:
        sys.exit(1)
    print("PASS: repo khớp với OpenAPI")


if __name__ == "__main__":
    main()
