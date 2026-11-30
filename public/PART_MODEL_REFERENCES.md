# 부품 모델 구조 참고

2026-11-30 확인. APEX 5.0의 모든 형상은 코드로 새로 생성한 게임용 모델입니다. 제조사 CAD·사진·로고를 복제하거나 제품의 실제 치수, 인증 성능, 정비 절차를 제공하지 않습니다. 아래 자료는 부품의 구성과 연결 관계를 참고하는 데 사용했습니다.

| 자료 | 모델링에 참고한 구조 |
| --- | --- |
| [Garrett G-Series G25-550](https://www.garrettmotion.com/racing-and-performance/performance-catalog/turbo/g-series-g25-550/) | 압축기 스크롤·임펠러·센터 하우징·배기 하우징·플랜지·오일 피팅의 구분 |
| [Brembo GT kit](https://www.bremboparts.com/europe/en/products/upgrade/upgrade-gt-kit) | 대향 피스톤 고정 캘리퍼와 타공/슬롯·2피스 디스크의 구조 |
| [Brembo GT BM4](https://www.brembo.com/en/solutions/for-your-car/gt-bm4-kit) | 주조 캘리퍼의 유기적인 외형과 플로팅 디스크·벨의 구분 |
| [MAHLE piston systems](https://www.mahle.com/en/products-and-services/passenger-cars/piston-systems/) | 피스톤·링·핀·라이너·커넥팅 로드·베어링으로 이루어진 조립체 |
| [Porsche: The flat engine tradition](https://newsroom.porsche.com/en_US/technology/porsche-flat-engine-sports-car-tradition-design-principle-internal-combustion-engine-lightweight-power-dynamic-15767.html) | 중앙 크랭크축 양쪽으로 놓인 낮은 수평대향 실린더 뱅크 |

실린더 수와 뱅크 배치, 주조 하우징과 연결 부품은 선택한 차량 규격에 맞춰 단순화됩니다. 엔진 내부는 정적 검사 모델입니다. 제조사별 밸브 타이밍, 실측 간극, 정확한 크랭크 위상 및 유체 흐름까지 계산하는 기계 CAD/정비 시뮬레이터는 아닙니다.

## v6 exterior and cockpit study

- Porsche Newsroom, [911 exterior: design and body](https://newsroom.porsche.com/en/press-kits/911/Exterior--design-and-body.html): headlamp integration, cooling apertures, rear lamp and bumper organization.
- Mazda UK, [MX-5 styling](https://mazdamediapacks.com/en/mazda-mx-5-roadster-and-mx-5-rf/product-details/styling.html): compact roadster proportions, swept lamps, bonnet and fender transitions.

These references informed the original APEX procedural surfaces, without copying manufacturer imagery, CAD assets, badges, or exact production dimensions. The internal additions are simplified static inspection assemblies; their presence does not simulate their electrical or fluid behavior.
