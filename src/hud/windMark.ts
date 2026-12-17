/** Lettering cut for the Reach. The long leg of the R is also the line
 * of the kite. Keep the hairlines open at the smallest portrait size. */
export const windMark=`<svg class="wind-name" viewBox="-9 -13 820 190" fill="none" aria-hidden="true">
<defs>
 <linearGradient id="reach-letter" x1="0" y1="0" x2="0" y2="1">
  <stop stop-color="#fffef0"/><stop offset=".43" stop-color="#ffedbe"/><stop offset=".48" stop-color="#ffd799"/>
  <stop offset=".65" stop-color="#ffcf80"/><stop offset="1" stop-color="#e5904d"/>
 </linearGradient>
 <linearGradient id="reach-trail">
  <stop stop-color="#ffd59b" stop-opacity="0"/><stop offset=".22" stop-color="#ffd088"/><stop offset=".45" stop-color="#fff6cd"/>
  <stop offset=".87" stop-color="#ffca75"/><stop offset="1" stop-color="#ffecbd" stop-opacity="0"/>
 </linearGradient>
 <g id="reach-stamp" fill-rule="evenodd">
  <path d="M65 8Q68 8 70 2L73 2L74 43L71 43C65 16 49 9 36 12C13 16 14 35 25 43C34 50 59 58 69 70C86 90 74 119 47 123C24 126 14 111 6 123L3 123L0 79L3 79C9 103 24 118 43 116C68 113 67 92 53 82C42 74 25 71 11 57C-6 36 7 8 32 5C46 3 56 10 65 8Z"/>
  <path d="M81 29V26H126V29Q113 30 113 38V72L147 36Q153 30 140 29V26H177V29Q164 31 155 40L129 67L165 108Q171 115 183 118V121H139V118Q149 117 143 109L116 77L113 81V110Q113 117 126 118V121H81V118Q94 117 94 110V38Q94 30 81 29Z"/>
  <path transform="translate(6)" d="M165 29V26H210V29Q197 30 203 40L223 75L244 39Q250 30 235 29V26H271V29Q259 30 253 40L227 85V108Q227 117 242 118V121H193V118Q208 117 208 108V84L181 40Q176 31 165 29Z"/>
  <g transform="translate(25)">
  <path d="M280 8H332C393 8 394 59 346 71C373 91 380 147 463 144C410 159 374 136 355 114L326 75H318V105Q318 117 335 118V121H280V118Q297 117 297 105V22Q297 11 280 11ZM318 16V68H326C366 68 361 9 318 16Z"/>
  <path d="M389 26H462L464 50H461Q455 33 441 33H421V69H437Q448 69 450 54H453V91H450Q448 76 437 76H421V105Q421 114 429 114H443Q457 114 467 94H470L465 121H389V118Q402 117 402 109V38Q402 30 389 29Z"/>
  <path d="M467 118Q478 116 483 105L518 23H522L558 106Q563 117 574 118V121H530V118Q541 117 538 108L531 91H497L490 108Q487 117 500 118V121H467ZM500 84H528L514 50Z"/>
  <path d="M651 24L654 59H651C642 34 626 25 608 34C578 49 582 111 614 115C629 117 643 110 653 95L657 98C646 118 631 125 610 123C546 117 553 19 620 24C640 25 646 34 648 24Z"/>
  <path d="M661 26H706V29Q693 30 693 39V69H737V39Q737 30 724 29V26H769V29Q756 30 756 39V108Q756 117 769 118V121H724V118Q737 117 737 108V76H693V108Q693 117 706 118V121H661V118Q674 117 674 108V39Q674 30 661 29Z"/>
  </g>
 </g>
 <path id="sail-rune" d="M0-16C2-7 6-3 15 0C6 3 2 7 0 16C-2 7-6 3-15 0C-6-3-2-7 0-16Z"/>
</defs>
<use href="#reach-stamp" fill="#3a1424" stroke="#271324" stroke-width="4" stroke-linejoin="round" transform="translate(0 3)" opacity=".7"/>
<use href="#reach-stamp" stroke="#ffe5b6" stroke-width="1.25" fill="url(#reach-letter)" stroke-linejoin="round"/>
<g stroke="url(#reach-trail)" stroke-linecap="round">
 <path d="M0 147C115 168 228 120 353 142C397 151 406 169 463 163C576 150 674 117 805 143" stroke-width="3"/>
 <path d="M0 155C119 170 244 127 327 149C367 164 388 165 412 167M444 154C578 154 617 127 803 149" stroke-width="1.3"/>
</g>
<g fill="#fff1c4">
 <use href="#sail-rune" transform="translate(65 141) scale(.43)"/><use href="#sail-rune" transform="translate(227 133) scale(.29)"/>
 <use href="#sail-rune" transform="translate(521 123) scale(.19)"/><use href="#sail-rune" transform="translate(689 141) scale(.37)"/>
 <use href="#sail-rune" transform="translate(323 10) scale(.56)"/>
</g>
<g class="wind-spark" transform="translate(25)">
 <path d="M328 143L346 122L366 143L346 164Z" fill="#a32938" stroke="#ffc468" stroke-width="2.8"/>
 <use href="#sail-rune" transform="translate(346 143) scale(.94)" fill="#fff7c7"/>
</g>
</svg>`;
