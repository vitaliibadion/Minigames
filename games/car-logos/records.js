const recordsKey = "our-little-arcade.car-logos.records.v1";
const nicknameKey = "our-little-arcade.car-logos.nickname.v1";

export function cleanNickname(value) {
  return Array.from(value.trim()).slice(0, 12).join("");
}

export function sortRecords(records) {
  return [...records].sort((a, b) =>
    b.correct - a.correct || b.accuracy - a.accuracy || a.date.localeCompare(b.date)).slice(0, 10);
}

function isRecord(record) {
  return record && typeof record.nickname === "string" && Number.isInteger(record.correct) && record.correct >= 0
    && Number.isInteger(record.answered) && record.answered >= record.correct
    && Number.isInteger(record.accuracy) && record.accuracy >= 0 && record.accuracy <= 100
    && typeof record.date === "string" && Number.isFinite(Date.parse(record.date));
}

export function createRecordStore(storage) {
  function read(method, key) {
    try {
      return (storage ?? globalThis.localStorage)[method](key);
    } catch {
      return null;
    }
  }

  function getRecords() {
    try {
      const parsed = JSON.parse(read("getItem", recordsKey));
      return Array.isArray(parsed) ? sortRecords(parsed.filter(isRecord)) : [];
    } catch {
      return [];
    }
  }

  function set(key, value) {
    try {
      (storage ?? globalThis.localStorage).setItem(key, value);
      return true;
    } catch {
      return false;
    }
  }

  return {
    getRecords,
    saveResult(score, nickname, date = new Date()) {
      const record = { ...score, nickname: cleanNickname(nickname) || "Гість", date: date.toISOString() };
      return set(recordsKey, JSON.stringify(sortRecords([...getRecords(), record])));
    },
    getNickname: () => cleanNickname(read("getItem", nicknameKey) ?? ""),
    setNickname: (value) => set(nicknameKey, cleanNickname(value)),
    clear: () => set(recordsKey, "[]"),
  };
}
