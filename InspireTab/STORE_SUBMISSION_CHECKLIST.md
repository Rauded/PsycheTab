# Chrome Web Store Submission Checklist (PsycheTab)

Last updated: 2026-03-04

## Code and Package
- [ ] Manifest version: MV3
- [ ] Version number updated for release
- [ ] No unnecessary permissions in `manifest.json`
- [ ] No `.DS_Store` or local junk files in upload ZIP
- [ ] ZIP contains only runtime files required by the extension

## Functional QA (manual)
- [ ] New tab override loads without errors
- [ ] Upload image works (drag/drop and file picker)
- [ ] Add, move, resize, rotate, and delete canvas items work
- [ ] Save collage and rotation behavior work (`tab`, `15min`, `1hour`, `1day`)
- [ ] Popup opens settings and support link correctly
- [ ] Empty state displays correctly when no collages exist

## CWS Dashboard
- [ ] Store listing title/description finalized
- [ ] Category and language selected
- [ ] At least one screenshot uploaded
- [ ] 128x128 extension icon uploaded
- [ ] Privacy answers completed accurately
- [ ] Single-purpose description clearly stated
- [ ] Support contact email set

## Privacy Form Notes (for this codebase)
- [ ] Disclose local storage of user-uploaded images and layout metadata
- [ ] Declare no sale/transfer of user data
- [ ] Declare no remote analytics/telemetry (if still true)
- [ ] Provide hosted privacy policy URL in CWS dashboard

## Final Release Steps
- [ ] Upload ZIP package to CWS
- [ ] Resolve any automated warnings from CWS pre-check
- [ ] Submit for review
