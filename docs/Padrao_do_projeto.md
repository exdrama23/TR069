# PadrÃµes de Projeto e Arquitetura do Sistema TR-069

Este documento descreve detalhadamente as decisÃµes arquiteturais e os PadrÃµes de Projeto (Design Patterns) adotados no **Backend do Sistema de GestÃ£o TR-069**. O sistema foi desenhado para suportar alto volume de trÃ¡fego, escalabilidade (16.000+ CPEs simultÃ¢neos) e integraÃ§Ã£o resiliente com o servidor ACS (GenieACS).

---

## 1. Arquitetura Base: Modular Clean Architecture

A estrutura do projeto baseia-se na **Arquitetura Limpa Modular** (tambÃ©m conhecida como Screaming Architecture). Em vez de dividir o projeto por categorias tÃ©cnicas (uma pasta enorme com todos os controllers, outra com services), o sistema Ã© fatiado por **DomÃ­nios de NegÃ³cio**.

### Estrutura de Pastas
```text
src/
â”œâ”€â”€ core/               # Infraestrutura transversal, middlewares, erros e utils
â”œâ”€â”€ infra/              # ConexÃµes de DB, Redis, Circuit Breakers (Mundo Externo)
âœœâœ€â”€ integrations/       # Adaptadores de sistemas externos (GenieACS, IXC)
âœ”â”€â”€ modules/            # DomÃ­nios de NegÃ³cio
    â”œâ”€â”€ auth/           # AutenticaÃ§Ã£o, MFA, SessÃµes
    âœœâœ€â”€ cpe/            # Dispositivos, RPCs, LocalizaÃ§Ã£o, Descoberta
    âœœâœ€â”€ wifi/           # GestÃ£o de RÃ¡dio, SSIDs, Senhas TR-181/TR-098
    â”œâ”€â”€ monitoring/     # Telemetria, TimescaleDB, Pings
    â””â”€â”€ webhook/        # Escuta de eventos do IXC e GenieACS
```
**Vantagem:** O acoplamento ocorre apenas dentro de um mÃ³dulo. Se o domÃ­nio de wifi precisar ser refatorado, os outros mÃ³dulos permanecem intocados.

---

## 2. Design Patterns Implementados

Abaixo listamos os padrÃµes clÃ¡ssicos (GoF) e nativos de Cloud utilizados no sistema, com seus respectivos papÃ©is.

### 2.1. InjeÃ§Ã£o de DependÃªncias (DI) e InversÃ£o de Controle (IoC)
**Onde ocorre:** Em todo o sistema, gerenciado pela biblioteca tsyringe.
**Como funciona:** As classes nao criam suas dependÃªncias usando new diretamente. Elas declaram o que precisam no construtor, e o ContÃªner de InjeÃ§Ã£o injeta as instÃ¢ncias.
```typescript
@injectable()
export class WifiConfigService {
  constructor(
    @inject(WifiGenieAdapter) private adapter: WifiGenieAdapter,
    @inject(WifiStrategyFactory) private strategyFactory: WifiStrategyFactory
  ) {}
}
```
**BenefÃ­cio:** Promove altÃ­ssima testabilidade (facilita o Mock no Jest) e garante ciclo de vida (Singleton) sem gastar memÃ³ria desnecessÃ¡ria.

### 2.2. Strategy Pattern (PadrÃ£o EstratÃ©gia)
**Onde ocorre:** modules/wifi/strategies/
**Como funciona:** Provedores de internet lidam com roteadores modernos (TR-181) e antigos (TRLN
KˆHØ[XYHš[˜Ú\[ÈÚKQšH˜[ÈÜÜİZHÙ[[˜\ÈH›ØÛÜÈY‹Ù[ÙKˆ[H™^ˆ\ÜÛË[H]XİHÈ›İXYÜˆHÙ[XÚ[Û˜HH\İ˜]0êYÚXHÛÜœ™\ÜÛ™[H[H[\È™X[‚˜\\ØÜš\˜ÛÛœİİ˜]YŞHH\Ëœİ˜]YŞQ˜XİÜK™]Xİ
]šXÙJNÈ‹ËÈ™]Ü›˜HHÛ\ÜÙHŒNTİ˜]YŞHİHŒNİ˜]YŞBœ™]\›ˆİ˜]YŞKœ\œÙQ]šXÙJ]šXÙJNÂ˜ŠŠ™[™Y°ëXÚ[ÎŠŠˆÙH[X[š0èÈİ\™Ú\ˆ[H›İ›È›İØÛÛÈ
^ˆ‹LÍHTÔ
K˜\İHYXÚ[Û˜\ˆ[XH›İ˜HÛ\ÜÙHİ˜]YŞKİ[\š[™ÈÈš[˜ğë\[ÈX™\ËQ™XÚYÈ
ĞÔ
HÈÓÓQ‚‚‚ˆÈÈÈ‹ŒËˆ˜XØYH]\›ˆ
Y°èÛÈ˜XÚYJBŠŠ“Û™HØÛÜœ™NŠŠˆÚYšKœÙ\šXÙKËÜKœÙ\šXÙKË]]œÙ\šXÙKÂŠŠÛÛ[È[˜Ú[Û˜NŠŠˆ[YØ[Y[K\ÜØ\È\˜[HÛÙÛ\ÜÙ\È
Û\ÜÙ\È]\ÊHÚYØ[\ÈÛÛHXZ\ÈHÌ[š\Ëˆ\˜[HH™Y˜]Ü˜péğèÛË[\È›Ü˜[Hœ˜YÛY[Y\È[HZXÜ›Ë\Ù\špéÛÜÈ\ÜXğëYšXÛÜÈ
]]\Ù\ÜÚ[Û‹]]\™YÚ\İ˜][Û‹]ÊKˆÛÛYËHÛ\ÜÙHÜšYÚ[˜[›ÚHX[YHÛÛ[È[XH˜XÚYK™\\ÜØ[™ÈHÚ[XYHÚ[[˜Ú[ÜØ[Y[K‚ŠŠ™[™YšXÚ[ÎŠŠˆÈÛÛ›ÛYÜˆH\È›İ\È˜[È™XÚ\Ø\˜[HÙ\ˆ™Y\ØÜš]ÜËˆÈœ›Û[™X[]™HH\İXš[YYH\˜[H[XH™Y˜]Ü˜péğèÛÈXÛX\‹‚‚ˆÈÈÈ‹ˆY\\ˆÈÜ˜\\ˆ]\›ˆ
Y\YÜŠBŠŠ“Û™HØÛÜœ™NŠŠˆÜQÙ[šYPY\\‹ÚYšQÙ[šYPY\\‹Ù[šYS˜šPY\\‚ŠŠÛÛ[È[˜Ú[Û˜NŠŠˆ[™[ÜHHØ[XYHHÛÛ][šXØpéğèÛÈÜXH
^[ÜËÒ
HÛÛHÜÈÚ\İ[X\ÈYØYÜÈİHH\˜ÙZ\›ÜÈ
Ù[šYPPÔÊKˆ[\È˜Y^™[HH[™İXYÙ[HÈÙ[šYPPÔÈ\˜HH[™İXYÙ[HÈ›ÜÜÛÈÛpë[š[Ë‚ŠŠ™[™YšXÚ[ÎŠŠˆ\ÛÛ[Y[ËˆÙH[X[š0èÈ›ØØ\›[ÜÈÈÙ[šYPPÔÈÜˆİ]˜HÛÛpéğèÛÈHPÔË\[˜\ÈÈY\YÜˆ]YKHL	HH0ìÙÚXØHH™YğìØÚ[ÈÈÚ\İ[XH0êH™X\›İ™Z]YK‚‚‚ˆÈÈÈ‹Kˆ]™[\È	ˆX‹TİXˆ
ØœÙ\™\ŠBŠŠ“Û™HØÛÜœ™NŠŠˆÛÜ™KÙ]™[ËÙ]™[X\ËË]Y]œİXœØÜšX™\‹ËÛØÚÙ]œİXœØÜšX™\‹ÂŠŠÛÛ[È[˜Ú[Û˜NŠŠˆÈğìÙYÛÈH™YğìØÚ[È˜[ÈÜÜİZHÛÛX[™ÜÈ\˜HØ[˜\ˆÙÜÈH]Y]ÜšXH›È[Û™ÛÑˆ™[H\Ü\˜\ˆÙX”ÛØÚÙ]Ëˆ[HÙH[Z]HH^Xİ]\ˆHpéğèÛÈHÜš]\ˆ]YH[HXÛÛXÙ]N‚˜\\ØÜš\˜]ØZ]]™[\ËœX›\Ú
Ü™X]QÛXZ[‘]™[
ÛXZ[‘]™[\\Ë”œÑ^Xİ]YÜRY]Z[ÊJNÂ˜ŠŠ™[™YšXÚ[ÎŠŠˆ\ØXÛÜ[Y[È™\XØ[ˆÈ]Y]œİXœØÜšX™\ˆ\Øİ]HÈÜš]ÈHØ[˜H›È˜[˜ÛÈH›Ü›XH\ğë[˜Ü›Û˜KÙ[H[˜[^˜\ˆÈ[\ÈH™\ÜÜİHHTHš[˜Ú\[‚‚ˆÈÈÈ‹‹ˆÛİYS˜]]™H™\Ú[Y[˜ÙH]\›œÈ
Ú\˜İZ]œ™XZÙ\ˆ	ˆ™]JBŠŠ“Û™HØÛÜœ™NŠŠˆ[YÜ˜][ÛœËÙÙ[šYXXÜËÙÙ[šYK[˜šK˜Y\\‹ÂŠŠÛÛ[È[˜Ú[Û˜NŠŠˆÚ\İ[X\ÈPÔÈÛÜİ[X[H[™Ø\ÙØ\‹‚‹H
ŠÚ\˜İZ]œ™XZÙ\ŠŠˆÙHÈÙ[šYPPÔÈ˜[\ˆH™^™\ÈÙYİZY\Ë›ÜÜÛÈÚ\İ[XHXœ™HÈ\Ú[ÜˆÛÜ[™ÈH[™\™ÚXHH™YØ[™È\È™\]Z\ÚpéğíY\È]]˜[Y[H
˜\İQ˜Z[
Kˆ\ÜÛÈ]š]H]YHÈ›ÙKšœÈÜšYHš[\È[™š[š]\ÈH™\]Z\ÚpéğíY\È˜]˜Y\Ë\İİ\˜[™ÈHSHH\œX˜[™ÈÈ˜XÚÙ[™[Z\›ËˆH[\ÜÈ[H[\ÜÈ[H\İHÙHÈPÔÈ›ÛİH
[‹SÜ[ŠK‚‹H
Š”™]HÛÛHš]\ŠŠˆ\˜H˜[\ÈH™YH°è\Y\ËÈÚ\İ[XH[H›İ˜[Y[H
™]JKÜ°ê[HÛÛH]˜\ÛÈH[\È[X]0ìÜš[È
š]\ŠK[\Y[™È[HY™Z]ÈX[˜YHH™\]Z\ÚpéğíY\ÈH[XHğìÈ™^ˆÛÛ˜HÈPÔË‚‚ˆÈÈÈ‹Ëˆ™\ÜÚ]ÜH]\›ˆ
™\Üğë]Üš[ÊBŠŠ“Û™HØÛÜœ™NŠŠˆÛÜ™KÙKØ˜\ÙKœ™\ÜÚ]ÜKÈH\œ]Z]›ÜÈ
‹œ™\ÜÚ]ÜKÂŠŠÛÛ[È[˜Ú[Û˜NŠŠˆÈÚ\İ[XH\™H[XHÛ\ÜÙHXœİ˜]HH˜[˜ÛÈHYÜËˆ™[š[HÙ\špéÛÈÛÛšXÙHÈ›Ü›X]È\È]Y\šY\ÈÈ[Û™ÛÛÜÙKÓ[Û™ÛÑ‹ˆ[\È\[˜\ÈY[H[È™\Üğë]Üš[Îˆ™\ÜÚ]ÜK™š[™QÙ[šYPXÜÒY
Y
K‚ŠŠ™[™YšXÚ[ÎŠŠˆÙ[˜[^˜H\È˜]]]˜\ÈH\œ›ÈÈ˜[˜ÛÈH˜XÚ[]H[XH]\˜H›ØØHHÔ“HİH˜[˜ÛÈHYÜÈ
^ˆØZ\ˆÈ[Û™ÛÑˆ\˜HÜİÜ™\ÊK‚‚ˆÈÈÈ‹ˆZ[\ˆ]\›ˆ
ÛÛœİ]ÜŠBŠŠ“Û™HØÛÜœ™NŠŠˆ[Ù[\ËİÚYšKØZ[\œËİÚYšK\\˜[Y]\‹˜Z[\‹ÂŠŠÛÛ[È[˜Ú[Û˜NŠŠˆÛÛ™šYİ\˜\ˆ[HÚKQšH‹LNH[X[™H[H\œ˜^HÛÛ\^ÈÛÛHpî›\ÜÈ]Ë\ÜÈH˜[Ü™\Ëˆ[H™^ˆHÙ\˜\ˆ\ÜÙH[Ûœİ›È[›ÈÈ›^ËÈÛÛœİ]ÜˆÛÛ\0íYH\ÜÙHØš™]È\ÜÛÈH\ÜÛÈH›Ü›XH\İš][Y[H\İ0è]™[HÙ[HÚ[XY\È^\›˜\Ë‚‚‚ˆÈÈÈ‹Kˆİ]›Ş]\›‚ŠŠ“Û™HØÛÜœ™NŠŠˆ[Ù[\ËÛİ]›ŞÂŠŠÛÛ[È[˜Ú[Û˜NŠŠˆ™\Ú[pê›˜ÚXH[HZXÜ›ÜÜÙ\špéÛÜËˆÜÈÙXšÛÚÜÈ™XÙXšYÜÈ˜[ÈğèÛÈ\Ü\˜YÜÈÙYØ[Y[Kˆ[\ÈğèÛÈØ[›ÜÈ[H[XHØZ^HHØpëYH]0íZXØHÈ˜[˜ÛËˆ[HÛÜšÙ\ˆ0êˆ\ÜØHØZ^HH[™YØKˆÙHİ]™\ˆ]YYHH[™\™ÚXKH˜[œØpéğèÛÈ˜[È0êH\™YHHÈÚ\İ[XH™Z[šXÚXHH[™YØHHÛ™H\›İK‚‚‹KKB‚ˆÈÈËˆÛÛ˜Û\ğèÛÂ‚‘\ÜØH\œ]Z]]\˜H›ÚH\Ù[šYHš[Üš^˜[™ÈHÛÛ™šXXš[YYKˆ[HÚ\İ[XH[H[XÛÛ][šXØpéğíY\È
TÔÊH˜[ÈÙHØZ\ˆÜœ]YH[H\ÜÜÚ]]›È™\ÜÛ™]H\œ˜YÈİHÜœ]YH[XHÙ[šH›ÚH\Ü]YXÚYKˆÜÈY°íY\È[HÛÛš[ÈØ\˜[[H[HğìÙYÛÈ™]š\ğë]™[\İ0è]™[H^™[X[Y[HÛ\˜[HH˜[\Ë