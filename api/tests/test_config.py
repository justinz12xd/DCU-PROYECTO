from app.config import LOCAL_ORIGIN, parse_origins


def test_parse_origins_splits_and_trims() -> None:
    assert parse_origins(" https://empleo.vercel.app, http://localhost:5173 ") == (
        "https://empleo.vercel.app",
        "http://localhost:5173",
    )


def test_empty_origins_fall_back_to_localhost() -> None:
    assert parse_origins(" , ") == (LOCAL_ORIGIN,)
