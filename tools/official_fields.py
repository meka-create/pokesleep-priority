"""Officially confirmed Pokémon Sleep encounter metadata for fresh species.

These records complement scraped/wiki/third-party availability snapshots when
those sources lag an announced release. Keys include a form to prevent spreading
normal-form fields to unrelated variants. Keep this list intentionally small.

Source (2026-11-04 announcement; playable from 2026-11-16 15:00 JST):
https://www.pokemonsleep.net/news/343537333535313639343230353431393637/
"""
# Explicitly user-approved, announced species/form entries that may be shown
# in the PWA ahead of the game's release. No other future arrivals are included.
OFFICIAL_PREVIEW_KEYS = frozenset(('58:Hisui', '59:Hisui'))

OFFICIAL_ENCOUNTERS = {
    '546:default': ('すやすや', (0, 1, 6, 7, 8)),  # モンメン
    '547:default': ('すやすや', (0, 1, 6, 7, 8)),  # エルフーン
    # Announced 2026-11-25, playable in game from 2026-12-07 15:00 JST.
    # https://www.pokemonsleep.net/news/343537393738363838353333363932343138/
    '58:Hisui': ('すやすや', (0, 2, 3, 7, 8)),  # ガーディ（ヒスイ）
    '59:Hisui': ('すやすや', (0, 2, 3, 7, 8)),  # ウインディ（ヒスイ）
    # https://www.pokemonsleep.net/news/343730373637353830303339303836303831/
    '872:default': ('うとうと', (0, 3, 7)),  # ユキハミ
    '873:default': ('うとうと', (0, 3, 7)),  # モスノウ
    # Holiday habitat, like other costumes, does not indicate year-round availability.
    # https://www.pokemonsleep.net/news/343734363633303739343630373332393334/
    '447:Holiday': ('ぐっすり', (0, 7)),  # リオル (ホリデー)
}
