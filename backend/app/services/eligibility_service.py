from app.models.grant_cycle import GrantCycle


def validate_eligibility(cycle: GrantCycle, application_data: dict) -> list[str]:
    """Check *application_data* against the cycle's eligibility criteria.

    Returns a list of human-readable error messages.  An empty list means the
    application passes all eligibility checks.
    """
    errors: list[str] = []
    criteria: dict = cycle.eligibility_criteria or {}

    # --- required_fields: list of field names that must be present and non-empty
    required_fields: list[str] = criteria.get("required_fields", [])
    for field_name in required_fields:
        value = application_data.get(field_name)
        if value is None or (isinstance(value, str) and value.strip() == ""):
            errors.append(f"Missing required eligibility field: {field_name}")

    # --- min_values / max_values: numeric range checks
    min_values: dict = criteria.get("min_values", {})
    for field_name, min_val in min_values.items():
        value = application_data.get(field_name)
        if value is not None:
            try:
                if float(value) < float(min_val):
                    errors.append(
                        f"Field '{field_name}' must be at least {min_val}"
                    )
            except (TypeError, ValueError):
                errors.append(
                    f"Field '{field_name}' must be a numeric value"
                )

    max_values: dict = criteria.get("max_values", {})
    for field_name, max_val in max_values.items():
        value = application_data.get(field_name)
        if value is not None:
            try:
                if float(value) > float(max_val):
                    errors.append(
                        f"Field '{field_name}' must be at most {max_val}"
                    )
            except (TypeError, ValueError):
                errors.append(
                    f"Field '{field_name}' must be a numeric value"
                )

    # --- allowed_values: enum-style checks
    allowed_values: dict = criteria.get("allowed_values", {})
    for field_name, allowed in allowed_values.items():
        value = application_data.get(field_name)
        if value is not None and value not in allowed:
            errors.append(
                f"Field '{field_name}' must be one of {allowed}"
            )

    # --- date_ranges: {"field": {"min": "YYYY-MM-DD", "max": "YYYY-MM-DD"}}
    date_ranges: dict = criteria.get("date_ranges", {})
    for field_name, bounds in date_ranges.items():
        value = application_data.get(field_name)
        if value is not None:
            str_value = str(value)
            min_date = bounds.get("min")
            max_date = bounds.get("max")
            if min_date and str_value < str(min_date):
                errors.append(
                    f"Field '{field_name}' must not be before {min_date}"
                )
            if max_date and str_value > str(max_date):
                errors.append(
                    f"Field '{field_name}' must not be after {max_date}"
                )

    return errors


def validate_completeness(cycle: GrantCycle, application_data: dict) -> list[str]:
    """Check *application_data* against the cycle's form_schema required fields.

    Returns a list of missing field names.  An empty list means the
    application data is complete.
    """
    missing: list[str] = []
    form_schema: dict = cycle.form_schema or {}

    # --- Top-level "required" key: list of field names
    required_fields: list[str] = form_schema.get("required", [])
    for field_name in required_fields:
        value = application_data.get(field_name)
        if value is None or (isinstance(value, str) and value.strip() == ""):
            missing.append(field_name)

    # --- JSON-Schema style "properties" with per-field "required" flag
    properties: dict = form_schema.get("properties", {})
    for field_name, field_def in properties.items():
        if isinstance(field_def, dict) and field_def.get("required") is True:
            if field_name not in required_fields:
                value = application_data.get(field_name)
                if value is None or (isinstance(value, str) and value.strip() == ""):
                    missing.append(field_name)

    return missing
