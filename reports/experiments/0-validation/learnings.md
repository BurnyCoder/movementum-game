# Learnings from the comparison

- **Reading the source is not enough.** More than half of the first comparisons were off by more than 1%, although the rows had been written from the source. Most errors were small: a fuse that went off one step too early, a zone that began one step late, a wrong reading of which speed counts.
- **Errors of the simulation showed up as errors of many rows.** Two faults were in the program itself: thrown things ran one step early, and zones started one step late. Only an outside comparison could find them, because our own tests had been written with the same assumption.
- **Sometimes the task was wrong.** A few separate versions answered another question than the row, for example with another key held. Writing down start, inputs and reading exactly matters as much as the code.
- **Packages by other people are the better judge.** lr-core showed that a hundred red lines on exactly one spot push like a single one, which our row had wrong and our second version did not notice.
- **A source can disprove a trick.** The train boost of Half-Life has no push in the published code. We changed its badge instead of tuning the row until it agreed.
