import { useState } from "react";
import { useLocation } from "react-router-dom";
import { Checkbox } from "@montage-ui/core";
import { Segments } from "@/components/experience";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { t } from "@/lib/i18n";
import { CONTACT_MAILTO } from "@/lib/contact";

const address = CONTACT_MAILTO;

export function ProductFeedbackDialog({ onClose }: { onClose(): void }) {
  const location = useLocation();
  const [rating, setRating] = useState("");
  const [category, setCategory] = useState("");
  const [message, setMessage] = useState("");
  const [includeContext, setIncludeContext] = useState(false);
  const categories = [t("불편해요"), t("제안해요"), t("오류예요")];
  const body = [
    rating && t("평점 {rating}/5", { rating }),
    category && categories[Number(category) - 1],
    message.trim(),
    includeContext && location.pathname + " · " + window.innerWidth + "px",
  ]
    .filter(Boolean)
    .join("\n\n");
  const mail =
    address +
    "?subject=" +
    encodeURIComponent(t("마진에 의견 보내기")) +
    "&body=" +
    encodeURIComponent(body);

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent
        className="product-feedback-dialog"
        showCloseButton={false}
        disableOutsideClickClose
      >
        <DialogHeader>
          <DialogTitle>{t("마진에 의견 보내기")}</DialogTitle>
          <DialogDescription>
            {t("의견을 적고 메일 앱에서 보내 주세요.")}
          </DialogDescription>
        </DialogHeader>
        <DialogBody>
          <div className="field">
            <span className="field-label">{t("평점")}</span>
            <Segments
              fill
              label={t("평점")}
              value={rating}
              onChange={setRating}
              options={["1", "2", "3", "4", "5"].map((value) => ({
                value,
                label: value,
              }))}
            />
            <span className="product-feedback-scale" aria-hidden>
              <span>{t("아쉬워요")}</span>
              <span>{t("좋아요")}</span>
            </span>
          </div>
          <div className="field">
            <span className="field-label">{t("의견 유형")}</span>
            <Segments
              fill
              label={t("의견 유형")}
              value={category}
              onChange={setCategory}
              options={categories.map((label, index) => ({
                value: String(index + 1),
                label,
              }))}
            />
          </div>
          <label className="field">
            <span className="field-label">{t("의견")}</span>
            <Textarea
              rows={3}
              maxLength={600}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
          </label>
          <label className="product-feedback-context">
            <Checkbox
              checked={includeContext}
              onCheckedChange={setIncludeContext}
            />
            {t("화면 경로와 창 너비도 보내기")}
          </label>
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            {t("취소")}
          </Button>
          {message.trim() ? (
            <Button asChild>
              <a href={mail}>{t("메일 작성 열기")}</a>
            </Button>
          ) : (
            <Button disabled>{t("메일 작성 열기")}</Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
