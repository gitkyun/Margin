# 패딩 아이콘 대응표

대상은 변경 전 `src/components/icons.tsx`에 등록된 이름 69개다. `@montage-ui/icon` 4.2.0의 설치본에서 내보내는 이름을 확인했다. 같은 아이콘을 가리키던 별칭도 기존 호출을 위해 유지한다.

- 기존 69개 중 67개를 Montage에 대응했다. 이 중 27개에 공식 채움형이 있다.
- 기존 이름 중 `layers`, `chart`는 의미가 맞는 대응 아이콘이 없어 disarto를 유지한다.
- `active`가 참이면 채움형을 고른다. 요청한 채움형·굵은형이 없으면 선형을 고른다. 기존 이름을 알 수 없을 때는 원형 아이콘을 쓴다.

| 이름 | 이전 disarto | Montage line | Montage Fill | 비고 |
| --- | --- | --- | --- | --- |
| `home` | `Home` | `IconHome` | `IconHomeFill` | — |
| `book` | `Book` | `IconBook` | `IconBookFill` | — |
| `calendar` | `Calendar` | `IconCalendar` | `IconCalendarFill` | — |
| `file` | `FileText` | `IconDocumentText` | `IconDocumentTextFill` | — |
| `folder` | `Folder` | `IconFolder` | `IconFolderFill` | — |
| `tasks` | `CheckSquare` | `IconSquareCheck` | — | 사각 체크박스. 공식 채움형이 없어 선택 시에도 선형을 쓴다. |
| `feedback` | `ChatCircleLines` | `IconBubble` | `IconBubbleFill` | — |
| `message` | `ChatCircleLines` | `IconMessage` | `IconMessageFill` | — |
| `send` | `PaperPlaneUpRight` | `IconSend` | `IconSendFill` | — |
| `plus` | `Plus` | `IconPlus` | — | — |
| `close` | `Close` | `IconClose` | — | — |
| `check` | `Check` | `IconCheck` | — | — |
| `check-circle` | `CheckCircle` | `IconCircleCheck` | `IconCircleCheckFill` | — |
| `search` | `Search` | `IconSearch` | — | — |
| `chevron-right` | `ChevronRight` | `IconChevronRight` | — | — |
| `chevron-down` | `ChevronDown` | `IconChevronDown` | — | — |
| `chevron-left` | `ChevronLeft` | `IconChevronLeft` | — | — |
| `arrow-right` | `ArrowRight` | `IconArrowRight` | — | — |
| `arrow-left` | `ArrowLeft` | `IconArrowLeft` | — | — |
| `arrow-up-right` | `ArrowUpRight` | `IconArrowUpRight` | — | — |
| `more` | `MoreHorizontal` | `IconMoreHorizontal` | — | — |
| `settings` | `Sliders` | `IconTune` | — | — |
| `bell` | `Bell` | `IconBell` | `IconBellFill` | — |
| `moon` | `Moon` | `IconMoon` | — | — |
| `sun` | `Sun` | `IconSun` | — | — |
| `monitor` | `Monitor` | `IconDesktop` | `IconDesktopFill` | — |
| `logout` | `SignOut` | `IconLogout` | — | — |
| `menu` | `Menu` | `IconMenu` | — | — |
| `edit` | `Pencil` | `IconPencil` | `IconPencilFill` | — |
| `trash` | `Trash` | `IconTrash` | — | — |
| `upload` | `ArrowLineUp` | `IconUpload` | — | — |
| `download` | `Download` | `IconDownload` | — | — |
| `link` | `Link` | `IconLink` | — | — |
| `external` | `ArrowUpRight` | `IconExternalLink` | — | — |
| `clock` | `Clock` | `IconClock` | `IconClockFill` | — |
| `sparkles` | `Sparkle` | `IconSparkle` | `IconSparkleFill` | — |
| `warning` | `AlertTriangle` | `IconTriangleExclamation` | `IconTriangleExclamationFill` | — |
| `info` | `InfoCircle` | `IconCircleInfo` | `IconCircleInfoFill` | — |
| `lock` | `Lock` | `IconLock` | `IconLockFill` | — |
| `user` | `User` | `IconPerson` | `IconPersonFill` | — |
| `users` | `Users` | `IconPersons` | `IconPersonsFill` | — |
| `refresh` | `Refresh` | `IconRefresh` | — | — |
| `copy` | `Copy` | `IconCopy` | — | — |
| `eye` | `Eye` | `IconEye` | `IconEyeFill` | — |
| `layers` | `Layers` | — | — | 겹친 레이어를 뜻하는 대응 아이콘이 없어 기존 아이콘을 유지한다. |
| `panel` | `PanelRight` | `IconRightSide` | — | — |
| `full` | — | `IconFull` | — | 옆 창 집중 보기 |
| `minimize` | `Minimize` (Lucide) | — | — | 집중 보기에서 돌아가기 |
| `width-expand` | `UnfoldHorizontal` (Lucide) | — | — | 옆 창 넓게 보기 |
| `width-collapse` | `FoldHorizontal` (Lucide) | — | — | 옆 창을 원래 크기로 |
| `chevrons-left` | `ChevronDoubleLeft` | `IconChevronDoubleLeft` | — | — |
| `chevrons-right` | `ChevronDoubleRight` | `IconChevronDoubleRight` | — | — |
| `gear` | `Gear` | `IconSetting` | — | 공식 채움형이 없어 레일의 설정을 열어도 선형을 쓴다. |
| `paperclip` | `Paperclip` | `IconAttachment` | — | — |
| `filter` | `Funnel` | `IconFilter` | `IconFilterFill` | — |
| `grid` | `GridFour` | `IconApps` | — | 격자형 보기·메뉴. 원고 도구의 표 삽입은 `table`을 쓴다. |
| `list` | `List` | `IconList` | — | — |
| `help` | `Question` | `IconCircleQuestion` | `IconCircleQuestionFill` | — |
| `chevron` | `ChevronRight` | `IconChevronRight` | — | — |
| `dot` | `Circle` | `IconCircle` | `IconCircleFill` | — |
| `result` | `FileText` | `IconDocumentText` | `IconDocumentTextFill` | — |
| `minus` | `Minus` | `IconMinus` | — | — |
| `arrow-up` | `ArrowUp` | `IconArrowUp` | — | — |
| `chat` | `ChatLines` | `IconChat` | — | — |
| `clip` | `Paperclip` | `IconAttachment` | — | — |
| `flag` | `Flag` | `IconFlag` | `IconFlagFill` | — |
| `history` | `Clock` | `IconHistory` | — | — |
| `mic` | `Microphone` | `IconMicrophone` | `IconMicrophoneFill` | — |
| `stop` | `StopSolid` | `IconSquare` | `IconSquareFill` | 정지 버튼에는 채운 사각형을 쓴다. |
| `undo` | `Rotate` | `IconFlipBackward` | — | 원고 도구의 다시 실행에는 같은 아이콘을 좌우 반전해 쓴다. |
| `pause` | `Pause` | `IconPause` | — | — |
| `play` | `Play` | `IconPlay` | — | — |
| `chart` | `ChartBar` | — | — | 막대 차트를 뜻하는 대응 아이콘이 없어 기존 아이콘을 유지한다. |

## 직접 가져오던 아이콘 교체

연구 도우미의 첨부 메뉴와 원고 서식 도구를 공통 `Icon`으로 연결했다. `ResearchAssistant.tsx`에는 사용하지 않던 Lucide 가져오기만 남아 있어 제거했다. Kokonut 원본의 가져오기는 이번 변경 범위에서 제외했다.

| 추가 이름 | 이전 Lucide 또는 공통 이름 | Montage line | Montage Fill | 비고 |
| --- | --- | --- | --- | --- |
| `image` | `Image` | `IconImage` | `IconImageFill` | — |
| `bold` | `Bold` | `IconBold` | — | — |
| `italic` | `Italic` | — | — | Montage 대응이 없어 disarto `TextItalic` 사용. |
| `strikethrough` | `Strikethrough` | `IconStrikethrough` | — | — |
| `quote` | `Quote` | `IconQuote` | — | — |
| `table` | `grid` | — | — | Montage 대응이 없어 disarto `Table` 사용. |
| `ordered-list` | `ListOrdered` | `IconListOrdered` | — | — |
| `clear-format` | `RemoveFormatting` | — | — | Montage 대응이 없어 disarto `TextTOff` 사용. |
| `mic-off` | `Mic` | `IconMicrophoneSlash` | `IconMicrophoneSlashFill` | — |

## 화면 상태

- 모바일 하단 탭과 사이드 레일은 현재 상태를 `active`에 연결한다. 상단 탭은 기존 밑줄로 선택을 표시한다.
- 음성 입력 메뉴를 열면 `IconMicrophoneFill`, 닫혀 있으면 `IconMicrophoneSlash`를 쓴다. 녹음 시작·정지·일시정지는 각각의 동작 아이콘으로 표시한다.
- 상단 알림 벨의 상태는 읽지 않은 알림 수다. 알림 끄기 상태를 표시하는 화면은 없으며 Montage 4.2.0에도 벨 사선 아이콘이 없다.
- 보내기, 작은 버튼·칩·배지에는 공식 채움형을 쓴다. 목록, 상단의 아이콘 전용 버튼, 보조 설명에는 선형을 쓴다. 시작·진행을 안내하는 주요 화살표에는 굵은형을 쓴다.
