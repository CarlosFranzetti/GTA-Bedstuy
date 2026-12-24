const KE=0.05;
for (const street of [9.1,10]) {
  const H=street/2;
  console.log(`\nStreet ${street} m (half ${H})`);
  console.log('s    sedanW  wide(bigsuv)  slack=H-KE-2R  equal split each | lane sedan->centre, ->parked sedan, parked->kerb | lane sedan -> parked bigsuv | lane bigsuv->centre, lane bigsuv->parked sedan | two parked rows gap (sedan)');
  for (const s of [1,0.98,0.97,0.96,0.95]) {
    const R=2.061*s, B=2.31*s;
    const slack=H-KE-2*R;
    const o=(H-KE-R)/2;           // equal margins, ref sedan
    const cGap=o-R/2, clr=(H-KE-R)-(o+R/2);
    // parked bigsuv flush: centre H-KE-B/2, inner edge H-KE-B
    const clrBig=(H-KE-B)-(o+R/2);
    const laneBigCentre=o-B/2, laneBigParked=(H-KE-R)-(o+B/2);
    const rows=street-2*KE-2*R; // between inner edges of two parked sedans
    console.log(`${s.toFixed(2)} ${R.toFixed(3)} ${B.toFixed(3)} ${slack.toFixed(3)} ${(slack/2).toFixed(3)} | ${cGap.toFixed(3)} ${clr.toFixed(3)} ${KE.toFixed(2)} | ${clrBig.toFixed(3)} | ${laneBigCentre.toFixed(3)} ${laneBigParked.toFixed(3)} | ${rows.toFixed(3)}`);
  }
}
