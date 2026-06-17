"""Utilidades de fecha/hora en zona horaria de Lima."""
from datetime import date, datetime, time
from zoneinfo import ZoneInfo

LIMA = ZoneInfo("America/Lima")


def rango_dia_lima(dia: date) -> tuple[datetime, datetime]:
    """Devuelve (inicio, fin) de un día en hora de Lima, con tzinfo.
    Sirve para filtrar timestamps timestamptz por día local."""
    inicio = datetime.combine(dia, time.min, tzinfo=LIMA)
    fin = datetime.combine(dia, time.max, tzinfo=LIMA)
    return inicio, fin


def hoy_lima() -> date:
    return datetime.now(LIMA).date()
