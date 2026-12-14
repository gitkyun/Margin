import { Input } from "./input";

/**
 * 복사가 거부됐을 때 남기는 읽기 전용 주소 칸. 자동으로 사라지지 않고,
 * 누르거나 칸에 들어오면 주소 전체를 골라 두어 길게 눌러 복사하기 쉽게 합니다.
 */
export function CopyAddress({ label, url }: { label: string; url: string }) {
  return (
    <Input
      aria-label={label}
      fieldSize="medium"
      readOnly
      value={url}
      onFocus={(event) => event.currentTarget.select()}
      onClick={(event) => event.currentTarget.select()}
    />
  );
}
