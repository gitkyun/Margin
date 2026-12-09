#!/bin/zsh
# 2026-12-09 원본 화질 웹 영상: 4K crf 16 / 1440p crf 17 (x264 slow). 스크롤 영상은 4프레임마다 기준 프레임.
set -e
# 원본 영상은 저장소에 없습니다. 원본 폴더를 환경 변수로 지정하세요.
#   SRC=원본_작업폴더 FILM=브랜드필름_폴더 OUT=출력폴더 zsh encode_hq.sh
P="${SRC:?SRC에 원본 작업 폴더를 지정하세요}"; M="${OUT:-$P/media}"; B="${FILM:?FILM에 브랜드필름 폴더를 지정하세요}"
COM=(-an -c:v libx264 -preset slow -profile:v high -pix_fmt yuv420p -movflags +faststart)
SCRUB=(-g 4 -keyint_min 4 -bf 0)
run(){ # 이름 입력 필터 스크럽여부
  local name=$1 src=$2 vf=$3 sc=$4; local extra=(); [[ $sc == 1 ]] && extra=($SCRUB)
  ffmpeg -v error -y -i "$src" -vf "${vf}scale=3840:2160:flags=lanczos" $COM $extra -crf 16 "$M/$name-4k-hq.mp4"
  ffmpeg -v error -y -i "$src" -vf "${vf}scale=2560:1440:flags=lanczos" $COM $extra -crf 17 "$M/$name-1440p-hq.mp4"
  echo "done $name $(du -m "$M/$name-4k-hq.mp4" | cut -f1)MB / $(du -m "$M/$name-1440p-hq.mp4" | cut -f1)MB"
}
run intro-idle-v3 "$P/생성-준비/V2-반복영상_2026-12-08/intro-idle-v3_master_3840x2160_24fps.mp4" "" 0
run intro-film-v3 "$P/원본/영상/intro-film_topaz_2026-12-08T15_23_38.mp4" "" 1
run life-main-v2 "$P/원본/영상/life-main_minimax_2026-12-08T15_31_03.mp4" "crop=3824:2151:0:20," 1
# daily-film-v4: 원본 3800×2176 → 16:9로 자르고 흰 바탕(247)을 255로. 시작 사진(daily-still-v4.jpg)은 같은 필터로 첫 프레임을 뽑음
run daily-film-v4 "$P/원본/영상/ElevenLabs_video_topaz-video-upscale_2026-12-09T04_20_39.mp4" "scale=3840:-2:flags=lanczos,crop=3840:2160:0:19,colorlevels=rimax=0.969:gimax=0.969:bimax=0.969," 1
run studio-film-2d-v005 "$B/renders/film_2d_v005_4k/studio-film-2d-v005_4k_25fps_master.mp4" "" 1
echo ALL_DONE
