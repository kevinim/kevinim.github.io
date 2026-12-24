# 학군(ISD) 비교표

- 화면: "5 비교" 섹션 맨 위의 접힌 패널. 처음 열 때 `data/isd-compare-2026.json`과 CSS를 불러온다.
- 기본 열은 Allen, McKinney, Prosper, Lewisville(Flower Mound 대부분 포함). Frisco는 후보로 확정되지 않아 사용자가 켤 때만 보인다.
- 종합 점수와 순위는 만들지 않는다. 확인하지 못한 값은 `status: "unknown"`과 "미확인"으로 적는다.

## 자료 갱신

- `districts[].tea`는 레포의 TEA 2026 학교별 파일을 센 값이다. 직접 고치지 말고 `node scripts/build-isd-compare.cjs`를 실행한다. `--check`로 최신 여부를 확인한다.
- `districts[].facts`는 사람이 확인해 적는다. `checked`는 확인일, `via`는 공식 페이지가 아닌 보도로 확인했을 때의 출처다. `url`은 `trusted-link-policy.js`에 있는 공식 사이트만 쓴다.
- 중앙값은 학교 단위 값의 가운데 값이며 TEA의 학군 공식 점수가 아니다. 2026–27부터 일반 배정에서 빠진 학교(`school-lifecycle.js`), 유아 전용 학교, 대안 교육 시설은 뺀다.

## 2026-12-23 확인 출처 (보도)

- 학군 전체 등급: Community Impact 2026-08-14 (Prosper, Frisco), 2026-08-17 (Allen, McKinney)
- Lewisville 학군 등급 B(83점): Cross Timbers Gazette 2026-08-18, DFWChild 2026-12-15
- Lewisville Mill Street 초등의 유아 학교 전환: Cross Timbers Gazette 2026-06-09. 그래서 학교 수에서 뺀다.
- Flower Mound의 다른 학군(Argyle, Denton, Northwest, Grapevine-Colleyville): Wikipedia 문서. 공식 경계로는 확인하지 않았다.
- LISD의 전학 제한 학교 목록 페이지(`/enrollment/transfers/campuses-closed-and-limited-for-transfers`)는 2026-12-24에 404였다. https://www.lisd.net/enroll/transfers 에는 목록이 없다.
- Prosper 2027–28 중·고 경계 승인: Community Impact 2026-11-17
- Allen Advantage 접수 기간: The Eagle Angle 2026-01-06

2027–28 경계나 전입 모집이 발표되면 해당 `facts`를 갱신한다.
