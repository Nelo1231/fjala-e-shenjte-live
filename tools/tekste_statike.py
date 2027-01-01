#!/usr/bin/env python3
"""Formulat statike të miratuara nuk ripërkthehen gjatë përgatitjes së shërbesave."""
THEOS_KYRIOS_VERSES = (
    "Lavdëroni Zotin, se është i mirë, se përdëllimi i tij është përjetë.",
    "Të gjithë kombet më rrethuan dhe me emrin e tij i mposhta.",
    "Prej Zotit u bë kjo dhe është e çuditshme në sytë tanë.",
)

def validate_theos_kyrios(blocks, name="Mëngjesorja"):
    for i, b in enumerate(blocks):
        if b.get("kind") != "heading" or b.get("text", "").strip() != "Perëndi është Zoti":
            continue
        verses = []
        for item in blocks[i+1:]:
            if item.get("kind") == "heading":
                break
            if item.get("kind") == "verse":
                verses.append(item["text"])
        if tuple(verses) != THEOS_KYRIOS_VERSES:
            raise ValueError(f"{name}: vargjet statike te Perëndi është Zoti duhet të jenë nga tekstet tona, pa ripërkthim.")
