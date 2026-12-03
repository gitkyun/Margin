# 패딩 부품 대조표

기준일은 2026-12-03이며, 수정 전 커밋 `f201c4e`의 메뉴와 앱 소스를 대조했다.
기존 메뉴에는 컴포넌트 22개와 패턴 13개가 등록돼 있었다. 패턴은 `PATTERN_SECTIONS`의 공통 5개와 업무 8개를 셌다. 검색·페이지 이동에 들어가는 실제 링크 기준이다.

## 집계 기준

- `src`의 런타임 소스에서 이름을 가져오는 구문을 구문 트리로 읽었다. 여러 줄 가져오기, 별칭, 다시 내보내기, 문자열 동적 가져오기를 포함했다. 테스트, 문서 사이트, 번역 사전, 타입 전용 및 CSS 가져오기는 뺐다.
- 한 파일에서 같은 항목을 여러 번 가져와도 한 건으로 셌다. 부품 묶음과 외부 패키지는 하위 경로까지 파일을 중복 제거했다. 패딩 부품을 경유하는 화면은 원본 라이브러리의 직접 사용 파일 수에 더하지 않았다. 가져오기 수는 화면 노출이나 실행 횟수를 뜻하지 않는다.
- `문서 유무`는 변경 전 기준이다. 견본·용도 언급·간접 적용은 별도 페이지가 없더라도 기재했다. 공용 부품은 여러 화면에서 재사용하거나 패딩에서 표준으로 제공하는 부품을 뜻한다. 화면 전용은 기능이 한 화면·흐름에 묶인 경우, 내부 구현은 가져오기나 바탕 요소로 공개 사용법을 따로 둘 필요가 적은 경우다.
- 아래 표는 항목별로 센다. Montage의 하위 부품과 외부 패키지는 수량 단위가 달라 서로 더한 숫자를 제품 컴포넌트 개수로 쓰지 않는다.

| 출처 | 대조표 항목 | 문서 반영 |
| --- | ---: | --- |
| 자체 | 34 | 새 페이지 10개. 나머지는 기존 부품·패턴 또는 구현 참고. |
| Kokonut | 21 | 원본 목록 18개 중 새 페이지 16개. 제외 이력 2개와 내부 기반 3개는 표에 기록. |
| Montage | 71 | 원본 부품 16개를 한 페이지에서 시연. 나머지는 기존 페이지와 표에서 찾을 수 있다. |
| 외부 | 19 | 19개를 한 페이지에서 정리. 바로 조작할 수 있는 견본 3개를 제공한다. |

Kokonut은 [도입 매핑표](kokonut-map.md)와 [원본 매니페스트](kokonut-source-manifest-20261116.json)의 18개 항목을 현재 소스와 다시 대조했다. 루트에 남아 있는 구현 15개와 실제 화면에서 쓰는 첨부 어댑터를 문서로 옮겼다. 계정 드롭다운과 문맥 사용량 고리는 원본 참고용이다. 현재 앱에서 쓰는 로딩은 `AIWaitStatus`에서 확인했다.

## 자체

| 이름 | 출처 | 사용 파일 수 | 문서 유무 | 분류 | 추천과 이유 |
| --- | --- | ---: | --- | --- | --- |
| Accordion | 자체 | 0 | `/design-system.html#/components/accordion` | 공용 부품 | 문서화 · 기존 문서 유지. 접힘 목록과 Disclosure를 고르는 기준이 있어요. |
| Action Button | 자체 | 1 | `/design-system.html#/components/action-button` | 공용 부품 | 문서화 · 기존 문서 유지. 실행의 대기·진행·완료·오류 상태가 있어요. |
| Asset | 자체 | 0 | `/design-system.html#/components/asset` | 공용 부품 | 문서화 · 기존 문서 유지. 목록 앞 아이콘 틀과 상태 장식을 보여 줘요. |
| Badge | 자체 | 1 | `/design-system.html#/components/badge` | 공용 부품 | 문서화 · 기존 문서 유지. 상태의 의미와 색을 직접 고르는 기준이 있어요. |
| Button | 자체 | 91 | `/design-system.html#/components/button` | 공용 부품 | 문서화 · 기존 문서 유지. 버튼 위계·크기·아이콘의 공용 기준이에요. |
| Button Group | 자체 | 0 | `/design-system.html#/components/button-group` | 공용 부품 | 문서화 · 기존 문서 유지. 도구 묶음의 간격과 구분 기준이에요. |
| Callout | 자체 | 1 | `/design-system.html#/components/callout` | 공용 부품 | 문서화 · 기존 문서 유지. 본문 안내·주의·오류의 공용 기준이에요. |
| Chip · Tag Group | 자체 | 0 | `/design-system.html#/components/chip` | 공용 부품 | 문서화 · 기존 문서 유지. 선택 칩과 태그를 묶는 기준이에요. |
| Dialog | 자체 | 37 | `/design-system.html#/components/dialog` | 공용 부품 | 문서화 · 기존 문서 유지. 공용 대화상자와 초점·닫기 기준이에요. |
| Dropdown Menu | 자체 | 15 | `/design-system.html#/components/menu` | 공용 부품 | 문서화 · 기존 문서 유지. 항목별 동작을 펼치는 메뉴예요. |
| Glass Surface | 자체 | 0 | `/design-system.html#/components/surface` | 공용 부품 | 문서화 · 기존 문서 유지. 떠 있는 층의 재질을 고르는 기준이에요. |
| Input · FormField | 자체 | 26 | `/design-system.html#/components/input` | 공용 부품 | 문서화 · 기존 문서 유지. 라벨과 오류가 있는 한 줄 입력의 공용 기준이에요. |
| Notification Badge | 자체 | 0 | `/design-system.html#/components/notification-badge` | 공용 부품 | 문서화 · 기존 문서 유지. 읽지 않은 알림 점과 개수 기준이에요. |
| Progress Circle | 자체 | 0 | `/design-system.html#/components/progress-circle` | 공용 부품 | 문서화 · 기존 문서 유지. 수치로 확인한 원형 진행률 기준이에요. |
| Segmented Control | 자체 | 2 | `/design-system.html#/components/segmented` | 공용 부품 | 문서화 · 기존 문서 유지. 같은 자리의 보기 전환 기준이에요. |
| Skeleton | 자체 | 1 | `/design-system.html#/components/skeleton` | 공용 부품 | 문서화 · 기존 문서 유지. 콘텐츠가 들어올 자리를 표시하는 공용 기준이에요. |
| Tabs | 자체 | 7 | `/design-system.html#/components/tabs` | 공용 부품 | 문서화 · 기존 문서 유지. 화면 안 하위 영역 선택 기준이에요. |
| Sheet | 자체 | 1 | 없음 | 공용 부품 | 문서화 · `/design-system.html#/components/sheet` · 좁은 화면의 연구 메뉴와 알림에서 열기 방식이 달라요. |
| Spinner | 자체 | 4 | 없음 | 공용 부품 | 문서화 · `/design-system.html#/components/spinner` · 불확정 상태의 접근성 이름과 수치 진행률을 구분해요. |
| Search Field | 자체 | 4 | 없음 | 공용 부품 | 문서화 · `/design-system.html#/components/search-field` · 지우기 버튼의 이름과 키보드 초점이 있어요. |
| Disclosure | 자체 | 11 | Accordion에서 용도 언급 | 공용 부품 | 문서화 · `/design-system.html#/components/disclosure` · 접힘 내용의 페이지 검색과 접근성 동작이 있어요. |
| Hint | 자체 | 11 | Tooltip에 견본 | 공용 부품 | 문서화 · `/design-system.html#/components/hint` · 아이콘 버튼 이름과 툴팁의 역할을 구분해요. |
| Date Field · Time Field · Date Time Field | 자체 | 7 | 없음 | 공용 부품 | 문서화 · `/design-system.html#/components/date-field` · 날짜·시각 표시와 저장값 변환 규칙을 함께 다뤄요. |
| Compact Select · Compact Combobox | 자체 | 2 | Select에 Combobox 견본 | 공용 부품 | 문서화 · `/design-system.html#/components/compact-select` · 좁은 자리의 단일 선택과 검색 선택을 함께 비교해요. |
| File Dropzone · File Upload Row | 자체 | 7 | 파일 올리기 패턴에서 흐름을 설명 | 공용 부품 | 문서화 · `/design-system.html#/components/file-upload` · 고르기와 파일 행의 이름·크기·진행 상태를 함께 보여 줘요. |
| Dialog Footer | 자체 | 27 | Dialog에 견본·코드 | 공용 부품 | 문서화 · `/design-system.html#/components/dialog-footer` · 버튼 순서와 하단 안내를 독립적으로 찾을 수 있어요. |
| Textarea | 자체 | 13 | Input & Field와 Dialog에 견본 | 공용 부품 | 문서화 · `/design-system.html#/components/textarea` · 최소 줄 수와 오류 안내 기준을 찾을 수 있어요. |
| Section · TextAction · ListRow · Stepper · DateTile · Meter · Kbd · Avatar | 자체 | 0 | 공통 패턴 3개에 예시 | 공용 부품 | 문서화 · 기존 패턴을 유지해요. 여러 부품을 함께 쓰는 예시예요. |
| coss Tabs | 자체 | 1 | Tabs에 간접 | 내부 구현 | 표로만 기록 · 패딩 Tabs에서 Base UI 탭을 연결해요. |
| coss Segmented Control | 자체 | 1 | Segmented Control에 간접 | 내부 구현 | 표로만 기록 · Segmented Control에서 공통 모양과 배치를 재사용해요. |
| ensureGlassRefractFilter | 자체 | 2 | Glass Surface에서 재질을 설명 | 내부 구현 | 불필요 · 녹음 재생기와 세그먼트 컨트롤의 SVG 필터를 초기화해요. |
| useFocusReturn | 자체 | 1 | Dialog에서 초점 복귀를 설명 | 내부 구현 | 표로만 기록 · 대화상자와 파생 부품의 초점 복귀를 맡아요. |
| 날짜·시각 변환 함수 | 자체 | 0 | 없음 | 내부 구현 | 불필요 · 날짜·시각 문자열과 Date를 바꾸는 함수예요. |
| formatUploadSize | 자체 | 1 | 없음 | 내부 구현 | 불필요 · 파일 크기를 읽기 쉽게 바꾸는 함수예요. |

## Kokonut

| 이름 | 출처 | 사용 파일 수 | 문서 유무 | 분류 | 추천과 이유 |
| --- | --- | ---: | --- | --- | --- |
| [profile-dropdown](https://kokonutui.com/r/profile-dropdown.json) | Kokonut | 0 | 없음 | 공용 부품 | 문서화 · `/design-system.html#/components/profile-dropdown` · 현재 앱은 AccountMenuPanel을 사용해요. 남아 있는 원본의 참고 견본이에요. |
| [switch-button](https://kokonutui.com/r/switch-button.json) | Kokonut | 0 | 없음 | 내부 구현 | 표로만 기록 · 원본 파일이 없어요. 설정은 ThemeSwitch의 패딩 Segmented Control을 사용해요. |
| [ai-prompt](https://kokonutui.com/r/ai-prompt.json) | Kokonut | 2 | 없음 | 공용 부품 | 문서화 · `/design-system.html#/components/ai-prompt` · 연구 도우미의 기본 질문 입력창이에요. PromoHeader를 가져오는 파일도 포함했어요. |
| [ai-input-search](https://kokonutui.com/r/ai-input-search.json) | Kokonut | 1 | 없음 | 공용 부품 | 문서화 · `/design-system.html#/components/ai-input-search` · 연구 도우미의 요청 종류와 자료를 다루는 입력창이에요. |
| [ai-message-queue](https://kokonutui.com/r/ai-message-queue.json) | Kokonut | 1 | 없음 | 공용 부품 | 문서화 · `/design-system.html#/components/ai-message-queue` · 제품에서 분리해 쓰는 QueueList를 시연해요. |
| [ai-context-meter](https://kokonutui.com/r/ai-context-meter.json) | Kokonut | 1 | 없음 | 공용 부품 | 문서화 · `/design-system.html#/components/ai-context-meter` · ComposerCommands에 연결 코드가 있지만 화면에서는 호출하지 않아요. 원본 구현을 참고용으로 보여 줘요. |
| [ai-attachment](https://kokonutui.com/r/ai-attachment.json) | Kokonut | 1 | 없음 | 공용 부품 | 문서화 · `/design-system.html#/components/ai-attachment` · 독립 원본 파일 없이 MessageFileChips 어댑터를 렌더링해요. 어댑터를 가져오는 ResearchAssistant 1곳을 셌어요. |
| [ai-voice](https://kokonutui.com/r/ai-voice.json) | Kokonut | 1 | 없음 | 공용 부품 | 문서화 · `/design-system.html#/components/ai-voice` · 연구 도우미 음성 입력 시연에는 가상 파형을 써요. |
| [ai-model-selector](https://kokonutui.com/r/ai-model-selector.json) | Kokonut | 1 | 없음 | 공용 부품 | 문서화 · `/design-system.html#/components/ai-model-selector` · 공통 모델 설정을 거쳐 연구 도우미·설정·AI 작업대에 쓰여요. |
| [ai-tool-calls](https://kokonutui.com/r/ai-tool-calls.json) | Kokonut | 1 | 없음 | 공용 부품 | 문서화 · `/design-system.html#/components/ai-tool-calls` · 연구 도우미 답변에 연결된 작업을 보여 줘요. |
| [ai-loading](https://kokonutui.com/r/ai-loading.json) | Kokonut | 1 | 없음 | 공용 부품 | 문서화 · `/design-system.html#/components/ai-loading` · AIWaitStatus가 대기의 초기 상태에 실제 사용해요. |
| [ai-citations](https://kokonutui.com/r/ai-citations.json) | Kokonut | 2 | 없음 | 공용 부품 | 문서화 · `/design-system.html#/components/ai-citations` · 일반 답변과 웹 근거 답변의 인용을 표시해요. |
| [ai-autocomplete](https://kokonutui.com/r/ai-autocomplete.json) | Kokonut | 1 | 없음 | 공용 부품 | 문서화 · `/design-system.html#/components/ai-autocomplete` · 원고에서 커서 뒤에 이어쓰기 제안을 보여 줘요. |
| [ai-inline-edit](https://kokonutui.com/r/ai-inline-edit.json) | Kokonut | 1 | 없음 | 공용 부품 | 문서화 · `/design-system.html#/components/ai-inline-edit` · 원고에서 수정 제안과 원문을 비교해요. |
| [ai-send](https://kokonutui.com/r/ai-send.json) | Kokonut | 2 | 없음 | 공용 부품 | 문서화 · `/design-system.html#/components/ai-send` · 검토 알림·연구 초대에서 보내기와 취소에 쓰여요. |
| [ai-schedule](https://kokonutui.com/r/ai-schedule.json) | Kokonut | 1 | 없음 | 공용 부품 | 문서화 · `/design-system.html#/components/ai-schedule` · 미팅 시간 투표에서 공용 일정 카드와 시간 선택을 써요. |
| [ai-handoff](https://kokonutui.com/r/ai-handoff.json) | Kokonut | 0 | 없음 | 화면 전용 | 표로만 기록 · 현재 원본 파일과 화면 연결이 없어요. 도입 기록을 보존해요. |
| [clip-trimmer](https://kokonutui.com/r/clip-trimmer.json) | Kokonut | 1 | 없음 | 공용 부품 | 문서화 · `/design-system.html#/components/clip-trimmer` · 출처 녹음에서 구간을 조절하는 공용 트리머예요. |
| primitives/dropdown-menu | Kokonut | 2 | 없음 | 내부 구현 | 표로만 기록 · Kokonut 견본과 적용 부품이 사용하는 내부 기반이에요. |
| primitives/textarea | Kokonut | 2 | 없음 | 내부 구현 | 표로만 기록 · Kokonut 견본과 적용 부품이 사용하는 내부 기반이에요. |
| primitives/use-auto-resize-textarea | Kokonut | 2 | 없음 | 내부 구현 | 표로만 기록 · Kokonut 견본과 적용 부품이 사용하는 내부 기반이에요. |

## Montage

| 이름 | 출처 | 사용 파일 수 | 문서 유무 | 분류 | 추천과 이유 |
| --- | --- | ---: | --- | --- | --- |
| ActionArea | Montage | 1 | Dialog에 간접 | 내부 구현 | 표로만 기록 · 패딩 부품에서 조합해 쓰는 요소예요. 기존 페이지에서 선택 기준을 확인해요. |
| Alert | Montage | 1 | Dialog에서 확인 창 용도 언급 | 내부 구현 | 표로만 기록 · 패딩 부품에서 조합해 쓰는 요소예요. 기존 페이지에서 선택 기준을 확인해요. |
| AlertActionArea | Montage | 1 | Dialog에서 확인 창 용도 언급 | 내부 구현 | 표로만 기록 · 패딩 부품에서 조합해 쓰는 요소예요. 기존 페이지에서 선택 기준을 확인해요. |
| AlertActionAreaButton | Montage | 1 | Dialog에서 확인 창 용도 언급 | 내부 구현 | 표로만 기록 · 패딩 부품에서 조합해 쓰는 요소예요. 기존 페이지에서 선택 기준을 확인해요. |
| AlertContainer | Montage | 1 | Dialog에서 확인 창 용도 언급 | 내부 구현 | 표로만 기록 · 패딩 부품에서 조합해 쓰는 요소예요. 기존 페이지에서 선택 기준을 확인해요. |
| AlertContent | Montage | 1 | Dialog에서 확인 창 용도 언급 | 내부 구현 | 표로만 기록 · 패딩 부품에서 조합해 쓰는 요소예요. 기존 페이지에서 선택 기준을 확인해요. |
| AlertDescription | Montage | 1 | Dialog에서 확인 창 용도 언급 | 내부 구현 | 표로만 기록 · 패딩 부품에서 조합해 쓰는 요소예요. 기존 페이지에서 선택 기준을 확인해요. |
| AlertDimmer | Montage | 1 | Dialog에서 확인 창 용도 언급 | 내부 구현 | 표로만 기록 · 패딩 부품에서 조합해 쓰는 요소예요. 기존 페이지에서 선택 기준을 확인해요. |
| AlertHeading | Montage | 1 | Dialog에서 확인 창 용도 언급 | 내부 구현 | 표로만 기록 · 패딩 부품에서 조합해 쓰는 요소예요. 기존 페이지에서 선택 기준을 확인해요. |
| Button | Montage | 1 | Button에 간접 | 내부 구현 | 표로만 기록 · 패딩 부품에서 조합해 쓰는 요소예요. 기존 페이지에서 선택 기준을 확인해요. |
| Checkbox | Montage | 17 | Checkbox & Switch에 직접 | 공용 부품 | 문서화 · `/design-system.html#/components/montage` · 할 일·필터·전사·검토의 다중 선택. |
| ContentBadge | Montage | 1 | Badge에 간접 | 공용 부품 | 문서화 · `/design-system.html#/components/montage` · 패딩의 상태 배지 바탕과 크기를 맡아요. |
| DatePicker | Montage | 1 | 없음 | 공용 부품 | 문서화 · `/design-system.html#/components/montage` · DateField 안에서 날짜 UI를 담당해요. |
| Divider | Montage | 1 | Menu에 간접 | 내부 구현 | 표로만 기록 · 패딩 부품에서 조합해 쓰는 요소예요. 기존 페이지에서 선택 기준을 확인해요. |
| FallbackView | Montage | 1 | Empty & Toast에 간접 | 내부 구현 | 표로만 기록 · 패딩 부품에서 조합해 쓰는 요소예요. 기존 페이지에서 선택 기준을 확인해요. |
| FallbackViewActionArea | Montage | 1 | Empty & Toast에 간접 | 내부 구현 | 표로만 기록 · 패딩 부품에서 조합해 쓰는 요소예요. 기존 페이지에서 선택 기준을 확인해요. |
| FallbackViewContent | Montage | 1 | Empty & Toast에 간접 | 내부 구현 | 표로만 기록 · 패딩 부품에서 조합해 쓰는 요소예요. 기존 페이지에서 선택 기준을 확인해요. |
| FallbackViewText | Montage | 1 | Empty & Toast에 간접 | 내부 구현 | 표로만 기록 · 패딩 부품에서 조합해 쓰는 요소예요. 기존 페이지에서 선택 기준을 확인해요. |
| FormControl | Montage | 1 | Input & Field에 간접 | 내부 구현 | 표로만 기록 · 패딩 부품에서 조합해 쓰는 요소예요. 기존 페이지에서 선택 기준을 확인해요. |
| FormControlLabel | Montage | 1 | Input & Field에 간접 | 내부 구현 | 표로만 기록 · 패딩 부품에서 조합해 쓰는 요소예요. 기존 페이지에서 선택 기준을 확인해요. |
| FormControlMessage | Montage | 1 | Input & Field에 간접 | 내부 구현 | 표로만 기록 · 패딩 부품에서 조합해 쓰는 요소예요. 기존 페이지에서 선택 기준을 확인해요. |
| FormControlNegativeMessage | Montage | 1 | Input & Field에 간접 | 내부 구현 | 표로만 기록 · 패딩 부품에서 조합해 쓰는 요소예요. 기존 페이지에서 선택 기준을 확인해요. |
| IconButton | Montage | 3 | Button·Dialog·Callout에 간접 | 공용 부품 | 문서화 · `/design-system.html#/components/montage` · 아이콘 도구 버튼과 닫기 동작에 써요. |
| Loading | Montage | 1 | 없음 | 공용 부품 | 문서화 · `/design-system.html#/components/montage` · Spinner의 원형 로딩 기반이에요. |
| Menu | Montage | 1 | Menu에 간접 | 내부 구현 | 표로만 기록 · 패딩 부품에서 조합해 쓰는 요소예요. 기존 페이지에서 선택 기준을 확인해요. |
| MenuContent | Montage | 1 | Menu에 간접 | 내부 구현 | 표로만 기록 · 패딩 부품에서 조합해 쓰는 요소예요. 기존 페이지에서 선택 기준을 확인해요. |
| MenuItem | Montage | 1 | Menu에 간접 | 내부 구현 | 표로만 기록 · 패딩 부품에서 조합해 쓰는 요소예요. 기존 페이지에서 선택 기준을 확인해요. |
| MenuItemContent | Montage | 1 | Menu에 간접 | 내부 구현 | 표로만 기록 · 패딩 부품에서 조합해 쓰는 요소예요. 기존 페이지에서 선택 기준을 확인해요. |
| MenuList | Montage | 1 | Menu에 간접 | 내부 구현 | 표로만 기록 · 패딩 부품에서 조합해 쓰는 요소예요. 기존 페이지에서 선택 기준을 확인해요. |
| MenuTrigger | Montage | 1 | Menu에 간접 | 내부 구현 | 표로만 기록 · 패딩 부품에서 조합해 쓰는 요소예요. 기존 페이지에서 선택 기준을 확인해요. |
| Modal | Montage | 1 | Dialog에 간접 | 내부 구현 | 표로만 기록 · 패딩 부품에서 조합해 쓰는 요소예요. 기존 페이지에서 선택 기준을 확인해요. |
| ModalContainer | Montage | 3 | Dialog에 간접 | 내부 구현 | 표로만 기록 · 패딩 부품에서 조합해 쓰는 요소예요. 기존 페이지에서 선택 기준을 확인해요. |
| ModalContent | Montage | 1 | Dialog에 간접 | 내부 구현 | 표로만 기록 · 패딩 부품에서 조합해 쓰는 요소예요. 기존 페이지에서 선택 기준을 확인해요. |
| ModalDimmer | Montage | 2 | Dialog에 간접 | 내부 구현 | 표로만 기록 · 패딩 부품에서 조합해 쓰는 요소예요. 기존 페이지에서 선택 기준을 확인해요. |
| ModalHeading | Montage | 2 | Dialog에 간접 | 내부 구현 | 표로만 기록 · 패딩 부품에서 조합해 쓰는 요소예요. 기존 페이지에서 선택 기준을 확인해요. |
| ModalNavigation | Montage | 1 | 없음 | 내부 구현 | 표로만 기록 · 패딩 Sheet에서 연결해요. |
| ModalNavigationButton | Montage | 1 | 없음 | 내부 구현 | 표로만 기록 · 패딩 Sheet에서 연결해요. |
| ModalSummary | Montage | 1 | Dialog에 간접 | 내부 구현 | 표로만 기록 · 패딩 부품에서 조합해 쓰는 요소예요. 기존 페이지에서 선택 기준을 확인해요. |
| Option | Montage | 1 | Select에 간접 | 내부 구현 | 표로만 기록 · 패딩 부품에서 조합해 쓰는 요소예요. 기존 페이지에서 선택 기준을 확인해요. |
| ProgressIndicator | Montage | 6 | Date · Meter · Kbd에 간접 | 공용 부품 | 문서화 · `/design-system.html#/components/montage` · 준비 비율과 진행률을 막대로 표시해요. |
| ProgressStepIndicator | Montage | 1 | 없음 | 화면 전용 | 문서화 · `/design-system.html#/components/montage` · 시작 안내의 질문 순서를 나타내요. |
| ProgressStepIndicatorItem | Montage | 1 | 없음 | 화면 전용 | 문서화 · `/design-system.html#/components/montage` · 시작 안내의 단계 개별 표시예요. |
| PushBadge | Montage | 1 | 알림 배지·피드백에 직접 | 공용 부품 | 문서화 · `/design-system.html#/components/montage` · 점·개수와 최대값 표시를 맡아요. |
| RadioGroup | Montage | 3 | 없음 | 공용 부품 | 문서화 · `/design-system.html#/components/montage` · 시작 안내와 교수 응답의 단일 선택. |
| RadioGroupItem | Montage | 3 | 없음 | 공용 부품 | 문서화 · `/design-system.html#/components/montage` · RadioGroup의 선택지. |
| respondDown | Montage | 1 | 색·레이아웃에서 동작 기준을 설명 | 내부 구현 | 불필요 · 테마 또는 반응형 조건을 연결하는 코드예요. |
| respondUp | Montage | 1 | 색·레이아웃에서 동작 기준을 설명 | 내부 구현 | 불필요 · 테마 또는 반응형 조건을 연결하는 코드예요. |
| SearchField | Montage | 1 | 없음 | 내부 구현 | 표로만 기록 · 패딩 Search Field에서 연결해요. |
| SectionMessage | Montage | 1 | Callout에 간접 | 공용 부품 | 문서화 · `/design-system.html#/components/montage` · 패딩 Callout의 안내와 오류 기반이에요. |
| Select | Montage | 1 | Select에 간접 | 내부 구현 | 표로만 기록 · 패딩 부품에서 조합해 쓰는 요소예요. 기존 페이지에서 선택 기준을 확인해요. |
| Skeleton | Montage | 1 | Skeleton에 간접 | 내부 구현 | 표로만 기록 · 패딩 부품에서 조합해 쓰는 요소예요. 기존 페이지에서 선택 기준을 확인해요. |
| Slider | Montage | 1 | 없음 | 화면 전용 | 문서화 · `/design-system.html#/components/montage` · 녹음 재생 탐색에 직접 연결해요. |
| Switch | Montage | 3 | Checkbox & Switch에 직접 | 공용 부품 | 문서화 · `/design-system.html#/components/montage` · 설정·미팅 반복·소리 제어. |
| Table | Montage | 2 | 없음 | 화면 전용 | 표로만 기록 · 원고 읽기와 설정의 사용 내역에서 조합해요. |
| TableBody | Montage | 2 | 없음 | 화면 전용 | 표로만 기록 · 원고 읽기와 설정의 사용 내역에서 조합해요. |
| TableCell | Montage | 2 | 없음 | 화면 전용 | 표로만 기록 · 원고 읽기와 설정의 사용 내역에서 조합해요. |
| TableHead | Montage | 2 | 없음 | 화면 전용 | 표로만 기록 · 원고 읽기와 설정의 사용 내역에서 조합해요. |
| TableHeadCell | Montage | 2 | 없음 | 화면 전용 | 표로만 기록 · 원고 읽기와 설정의 사용 내역에서 조합해요. |
| TableRow | Montage | 2 | 없음 | 화면 전용 | 표로만 기록 · 원고 읽기와 설정의 사용 내역에서 조합해요. |
| TextArea | Montage | 1 | Input & Field에 간접 | 내부 구현 | 표로만 기록 · 패딩 부품에서 조합해 쓰는 요소예요. 기존 페이지에서 선택 기준을 확인해요. |
| TextButton | Montage | 1 | Button에 간접 | 내부 구현 | 표로만 기록 · 패딩 부품에서 조합해 쓰는 요소예요. 기존 페이지에서 선택 기준을 확인해요. |
| TextField | Montage | 1 | Input & Field에 간접 | 내부 구현 | 표로만 기록 · 패딩 부품에서 조합해 쓰는 요소예요. 기존 페이지에서 선택 기준을 확인해요. |
| theme | Montage | 1 | 색·레이아웃에서 동작 기준을 설명 | 내부 구현 | 불필요 · 테마 또는 반응형 조건을 연결하는 코드예요. |
| ThemeProvider | Montage | 1 | 색·레이아웃에서 동작 기준을 설명 | 내부 구현 | 불필요 · 테마 또는 반응형 조건을 연결하는 코드예요. |
| TimePicker | Montage | 1 | 없음 | 공용 부품 | 문서화 · `/design-system.html#/components/montage` · TimeField 안에서 시각 UI를 담당해요. |
| ToggleIcon | Montage | 1 | 없음 | 화면 전용 | 문서화 · `/design-system.html#/components/montage` · 녹음 재생·일시정지 버튼에 연결해요. |
| Tooltip | Montage | 1 | Tooltip에 간접 | 내부 구현 | 표로만 기록 · 패딩 부품에서 조합해 쓰는 요소예요. 기존 페이지에서 선택 기준을 확인해요. |
| TooltipContent | Montage | 1 | Tooltip에 간접 | 내부 구현 | 표로만 기록 · 패딩 부품에서 조합해 쓰는 요소예요. 기존 페이지에서 선택 기준을 확인해요. |
| TooltipTrigger | Montage | 1 | Tooltip에 간접 | 내부 구현 | 표로만 기록 · 패딩 부품에서 조합해 쓰는 요소예요. 기존 페이지에서 선택 기준을 확인해요. |
| useThemeControl | Montage | 1 | 색·레이아웃에서 동작 기준을 설명 | 내부 구현 | 불필요 · 테마 또는 반응형 조건을 연결하는 코드예요. |
| @montage-ui/icon | Montage | 3 | 아이콘 파운데이션 | 공용 부품 | 문서화 · 기존 아이콘 목록과 검색을 유지해요. |

## 외부

| 이름 | 출처 | 사용 파일 수 | 문서 유무 | 분류 | 추천과 이유 |
| --- | --- | ---: | --- | --- | --- |
| Tiptap | 외부 | 4 | 검토 의견·원고 버전 패턴에 간접 | 화면 전용 | 표로만 기록 · `/design-system.html#/components/external-libraries` · 원고 편집기·이어쓰기·수정 제안. |
| sonner | 외부 | 59 | Empty & Toast에 직접 | 공용 부품 | 문서화 · `/design-system.html#/components/external-libraries` · 공용 실행 결과 알림. |
| motion | 외부 | 30 | 움직임 파운데이션에서 규칙 설명 | 내부 구현 | 표로만 기록 · `/design-system.html#/components/external-libraries` · 시작 화면·목록 행·연구 도우미 전환. |
| @fullcalendar/react | 외부 | 1 | 없음 | 화면 전용 | 표로만 기록 · `/design-system.html#/components/external-libraries` · 연구 일정 달력. |
| @xyflow/react | 외부 | 1 | 없음 | 화면 전용 | 표로만 기록 · `/design-system.html#/components/external-libraries` · 연구 로드맵의 노드·연결선. |
| voice-glow | 외부 | 1 | 미팅 기록 패턴에 간접 | 내부 구현 | 표로만 기록 · `/design-system.html#/components/external-libraries` · 음성 입력 감지. |
| react-compare-slider | 외부 | 1 | 원고 버전 패턴에 견본 | 화면 전용 | 문서화 · `/design-system.html#/components/external-libraries` · 원고 버전 비교 손잡이. |
| cmdk | 외부 | 2 | 명령 팔레트 패턴에 간접 | 내부 구현 | 표로만 기록 · `/design-system.html#/components/external-libraries` · 명령 팔레트와 Compact Combobox. |
| @number-flow/react | 외부 | 1 | 없음 | 공용 부품 | 문서화 · `/design-system.html#/components/external-libraries` · RollingNumber의 자릿수 전환. |
| react-dropzone | 외부 | 1 | 파일 올리기 패턴에 간접 | 내부 구현 | 표로만 기록 · `/design-system.html#/components/external-libraries` · 공용 파일 선택·끌어 놓기 연결. |
| radix-ui | 외부 | 9 | Select·Menu에 간접 | 내부 구현 | 표로만 기록 · `/design-system.html#/components/external-libraries` · Compact Select·Kokonut 메뉴·필터. |
| @base-ui/react | 외부 | 5 | Tabs·Accordion에 간접 | 내부 구현 | 표로만 기록 · `/design-system.html#/components/external-libraries` · 탭·아코디언·Disclosure와 선택. |
| lucide-react | 외부 | 14 | 없음 | 내부 구현 | 표로만 기록 · `/design-system.html#/components/external-libraries` · Kokonut 원본 SVG 아이콘. |
| pdfjs-dist | 외부 | 3 | PDF 보기 패턴에 간접 | 화면 전용 | 표로만 기록 · `/design-system.html#/components/external-libraries` · PDF 페이지와 텍스트·미리보기. |
| @react-pdf/renderer | 외부 | 1 | 없음 | 내부 구현 | 표로만 기록 · `/design-system.html#/components/external-libraries` · 원고 PDF 생성. |
| @formkit/auto-animate | 외부 | 1 | 없음 | 내부 구현 | 표로만 기록 · `/design-system.html#/components/external-libraries` · 공용 목록 전환. |
| @floating-ui/react | 외부 | 1 | 없음 | 내부 구현 | 표로만 기록 · `/design-system.html#/components/external-libraries` · 전사문 선택 도구 위치. |
| react-markdown | 외부 | 3 | 없음 | 내부 구현 | 표로만 기록 · `/design-system.html#/components/external-libraries` · AI 답변·PDF 번역 본문. |
| disarto-icons-react | 외부 | 1 | 없음 | 내부 구현 | 표로만 기록 · `/design-system.html#/components/external-libraries` · 패딩 공용 Icon의 아이콘. |

## 확인한 소스

- 메뉴와 검색은 [문서 사이트 진입점](../../apps/home-preview/src/design-system/App.tsx)에서 확인했다.
- 패딩 실제 부품은 [공통 UI](../../apps/home-preview/src/components/ui), [Kokonut 구현](../../apps/home-preview/src/components/kokonut), [파일 첨부 어댑터](../../apps/home-preview/src/pages/assistant/MessageFileChips.tsx)에서 확인했다.
- Montage 4.2.0과 외부 라이브러리의 버전·라이선스는 [잠금 파일](../../apps/home-preview/package-lock.json) 및 설치된 패키지 메타데이터를 대조했다.
