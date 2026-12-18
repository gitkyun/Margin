/** 서면 피드백 내용 한도(IA v2 04 §7.2) */
export const WRITTEN_MAX = 50_000;

/** 미팅 메모 한도(DB `rms_save_record` meetings.memo) */
export const MEMO_MAX = 50_000;
/** 원고 본문 한도(DB `rms_save_record` documents.text) */
export const DOCUMENT_TEXT_MAX = 150_000;
/** 기록 하나의 저장 크기 한도는 1MB(1,048,576바이트)예요. DB가 띄어쓰기를 더해 세므로 조금 낮게 잡아요. */
export const RECORD_BYTES_MAX = 1_000_000;
