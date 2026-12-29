-- Idempotent syllabus hierarchy sync generated from src/data/syllabus-hierarchy.json
-- Safe to re-run: preserves existing categories, exams, subjects, and linked mock tests.
begin;

-- Category: SSC (ssc)
insert into public.exam_categories (name, slug, display_order)
select 'SSC', 'ssc', 1
where not exists (select 1 from public.exam_categories where slug = 'ssc');

insert into public.exams (category_id, name, slug, description, is_active, official_source_url, stages_json, pattern_json, syllabus_json)
select c.id, 'SSC CGL', 'ssc-cgl', 'Combined Graduate Level examination for Group B & C central government posts across Tier 1 and Tier 2 CBT.', true, 'https://ssc.gov.in', '["Tier 1 (CBT)","Tier 2 Paper I (CBT)","Paper II (Statistics - JSO)"]'::jsonb, '{"questions":100,"marks":200,"duration_minutes":60,"positive_marks":2,"negative_marks":0.5,"negative_label":"-0.50","summary":"Tier 1: 100 Qs · 200 Marks · 60 Min · +2 / -0.50 | Tier 2: 150 Qs (2h 30m)"}'::jsonb, '[{"stage":"Tier 1 & 2","subject":"Quantitative Aptitude","topics":["Number System","Decimals & Fractions","Percentages","Ratio & Proportion","Averages","SI & CI","Profit, Loss & Discount","Partnership","Mixture & Alligation","Time & Distance","Time & Work","Algebra & Surds","Linear Equations","Geometry (Triangles, Circles, Polygons)","Mensuration 2D & 3D","Trigonometry & Heights/Distances","Statistical Charts & Probability"]},{"stage":"Tier 1 & 2","subject":"General Intelligence & Reasoning","topics":["Analogies","Classification","Number & Figural Series","Coding-Decoding","Numerical Operations","Venn Diagrams","Syllogism","Blood Relations","Direction Sense","Seating Arrangement & Ranking","Space Visualization","Paper Folding & Punched Hole","Embedded Figures","Mirror & Water Images","Critical Thinking"]},{"stage":"Tier 1 & 2","subject":"English Comprehension","topics":["Error Spotting","Fill in the Blanks","Sentence Improvement","Active & Passive Voice","Direct & Indirect Narration","Synonyms & Antonyms","Spelling Correction","Idioms & Phrases","One-Word Substitution","Para Jumbles","Cloze Passage","Reading Comprehension"]},{"stage":"Tier 1 & 2","subject":"General Awareness","topics":["Ancient, Medieval & Modern History","Culture & Heritage","Indian & World Geography","Basic Economics","Polity & Constitution","Everyday Physics, Chemistry & Biology","Scientific Research","Environment","Current Affairs & Static GK"]},{"stage":"Tier 2","subject":"Computer Knowledge","topics":["Computer Basics (CPU, I/O, Memory)","Operating Systems & Shortcuts","MS Word, Excel & PowerPoint","Internet & Emails","Networking & Protocols","Cyber Security & Threats"]},{"stage":"Tier 2 Paper II","subject":"Statistics","topics":["Data Collection & Presentation","Central Tendency & Dispersion","Moments, Skewness & Kurtosis","Correlation & Regression","Probability & Bayes Theorem","Probability Distributions","Sampling Theory","Z, t, Chi-Square & F Tests","ANOVA","Time Series & Index Numbers"]}]'::jsonb
from public.exam_categories c
where c.slug = 'ssc'
  and not exists (select 1 from public.exams e where e.slug = 'ssc-cgl');
update public.exams
set
  syllabus_json = case when syllabus_json is null or syllabus_json = '[]'::jsonb then '[{"stage":"Tier 1 & 2","subject":"Quantitative Aptitude","topics":["Number System","Decimals & Fractions","Percentages","Ratio & Proportion","Averages","SI & CI","Profit, Loss & Discount","Partnership","Mixture & Alligation","Time & Distance","Time & Work","Algebra & Surds","Linear Equations","Geometry (Triangles, Circles, Polygons)","Mensuration 2D & 3D","Trigonometry & Heights/Distances","Statistical Charts & Probability"]},{"stage":"Tier 1 & 2","subject":"General Intelligence & Reasoning","topics":["Analogies","Classification","Number & Figural Series","Coding-Decoding","Numerical Operations","Venn Diagrams","Syllogism","Blood Relations","Direction Sense","Seating Arrangement & Ranking","Space Visualization","Paper Folding & Punched Hole","Embedded Figures","Mirror & Water Images","Critical Thinking"]},{"stage":"Tier 1 & 2","subject":"English Comprehension","topics":["Error Spotting","Fill in the Blanks","Sentence Improvement","Active & Passive Voice","Direct & Indirect Narration","Synonyms & Antonyms","Spelling Correction","Idioms & Phrases","One-Word Substitution","Para Jumbles","Cloze Passage","Reading Comprehension"]},{"stage":"Tier 1 & 2","subject":"General Awareness","topics":["Ancient, Medieval & Modern History","Culture & Heritage","Indian & World Geography","Basic Economics","Polity & Constitution","Everyday Physics, Chemistry & Biology","Scientific Research","Environment","Current Affairs & Static GK"]},{"stage":"Tier 2","subject":"Computer Knowledge","topics":["Computer Basics (CPU, I/O, Memory)","Operating Systems & Shortcuts","MS Word, Excel & PowerPoint","Internet & Emails","Networking & Protocols","Cyber Security & Threats"]},{"stage":"Tier 2 Paper II","subject":"Statistics","topics":["Data Collection & Presentation","Central Tendency & Dispersion","Moments, Skewness & Kurtosis","Correlation & Regression","Probability & Bayes Theorem","Probability Distributions","Sampling Theory","Z, t, Chi-Square & F Tests","ANOVA","Time Series & Index Numbers"]}]'::jsonb else syllabus_json end,
  stages_json = case when stages_json is null or stages_json = '[]'::jsonb then '["Tier 1 (CBT)","Tier 2 Paper I (CBT)","Paper II (Statistics - JSO)"]'::jsonb else stages_json end,
  official_source_url = coalesce(nullif(official_source_url, ''), 'https://ssc.gov.in'),
  description = coalesce(nullif(description, ''), 'Combined Graduate Level examination for Group B & C central government posts across Tier 1 and Tier 2 CBT.')
where slug = 'ssc-cgl';

insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General Intelligence & Reasoning', 'general-intelligence-reasoning', 25, 50, 1
from public.exams e
where e.slug = 'ssc-cgl'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'general-intelligence-reasoning' or lower(s.name) = lower('General Intelligence & Reasoning'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General Awareness', 'general-awareness', 25, 50, 2
from public.exams e
where e.slug = 'ssc-cgl'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'general-awareness' or lower(s.name) = lower('General Awareness'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Quantitative Aptitude', 'quantitative-aptitude', 25, 50, 3
from public.exams e
where e.slug = 'ssc-cgl'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'quantitative-aptitude' or lower(s.name) = lower('Quantitative Aptitude'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'English Comprehension', 'english-comprehension', 25, 50, 4
from public.exams e
where e.slug = 'ssc-cgl'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'english-comprehension' or lower(s.name) = lower('English Comprehension'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Computer Knowledge', 'computer-knowledge', 20, 60, 5
from public.exams e
where e.slug = 'ssc-cgl'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'computer-knowledge' or lower(s.name) = lower('Computer Knowledge'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Statistics (JSO Paper II)', 'statistics', 100, 200, 6
from public.exams e
where e.slug = 'ssc-cgl'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'statistics' or lower(s.name) = lower('Statistics (JSO Paper II)'))
  );

insert into public.exams (category_id, name, slug, description, is_active, official_source_url, stages_json, pattern_json, syllabus_json)
select c.id, 'SSC CHSL', 'ssc-chsl', 'Combined Higher Secondary (10+2) examination for LDC, JSA, and DEO posts across Tier 1, Tier 2, and Skill/Typing test.', true, 'https://ssc.gov.in', '["Tier 1 (CBT)","Tier 2 (CBT)","Skill / Typing Test"]'::jsonb, '{"questions":100,"marks":200,"duration_minutes":60,"positive_marks":2,"negative_marks":0.5,"negative_label":"-0.50","summary":"Tier 1: 100 Qs · 200 Marks · 60 Min (15m/sec) · -0.50 | Tier 2: Merit (-1.00) + Typing"}'::jsonb, '[{"stage":"Tier 1 & 2","subject":"Quantitative Aptitude","topics":["Number System","Percentage","Ratio & Proportion","Square Roots & Averages","SI & CI","Profit, Loss & Discount","Partnership & Mixture","Time & Distance","Time & Work","Algebra & Surds","Geometry","Mensuration 2D & 3D","Trigonometry","Statistics & Probability"]},{"stage":"Tier 1 & 2","subject":"General Intelligence & Reasoning","topics":["Verbal & Non-Verbal Analogies","Classification & Series","Coding-Decoding","Venn Diagrams","Syllogism","Blood Relations","Seating Arrangement","Direction Sense","Embedded Figures","Paper Folding & Punching","Critical Thinking"]},{"stage":"Tier 1 & 2","subject":"English Language","topics":["Spot the Error","Fill in the Blanks","Sentence Improvement","Voice & Narration","Synonyms & Antonyms","Spelling Check","Idioms & Phrases","One-Word Substitution","Para Jumbles","Cloze Passage","Reading Comprehension"]},{"stage":"Tier 1 & 2","subject":"General Awareness & Computer","topics":["History & Culture","Geography","Economic Scene","Polity & Constitution","Scientific Research","Current Events & Static GK","Computer Basics & OS","MS Office","Internet, Networking & Cyber Security"]}]'::jsonb
from public.exam_categories c
where c.slug = 'ssc'
  and not exists (select 1 from public.exams e where e.slug = 'ssc-chsl');
update public.exams
set
  syllabus_json = case when syllabus_json is null or syllabus_json = '[]'::jsonb then '[{"stage":"Tier 1 & 2","subject":"Quantitative Aptitude","topics":["Number System","Percentage","Ratio & Proportion","Square Roots & Averages","SI & CI","Profit, Loss & Discount","Partnership & Mixture","Time & Distance","Time & Work","Algebra & Surds","Geometry","Mensuration 2D & 3D","Trigonometry","Statistics & Probability"]},{"stage":"Tier 1 & 2","subject":"General Intelligence & Reasoning","topics":["Verbal & Non-Verbal Analogies","Classification & Series","Coding-Decoding","Venn Diagrams","Syllogism","Blood Relations","Seating Arrangement","Direction Sense","Embedded Figures","Paper Folding & Punching","Critical Thinking"]},{"stage":"Tier 1 & 2","subject":"English Language","topics":["Spot the Error","Fill in the Blanks","Sentence Improvement","Voice & Narration","Synonyms & Antonyms","Spelling Check","Idioms & Phrases","One-Word Substitution","Para Jumbles","Cloze Passage","Reading Comprehension"]},{"stage":"Tier 1 & 2","subject":"General Awareness & Computer","topics":["History & Culture","Geography","Economic Scene","Polity & Constitution","Scientific Research","Current Events & Static GK","Computer Basics & OS","MS Office","Internet, Networking & Cyber Security"]}]'::jsonb else syllabus_json end,
  stages_json = case when stages_json is null or stages_json = '[]'::jsonb then '["Tier 1 (CBT)","Tier 2 (CBT)","Skill / Typing Test"]'::jsonb else stages_json end,
  official_source_url = coalesce(nullif(official_source_url, ''), 'https://ssc.gov.in'),
  description = coalesce(nullif(description, ''), 'Combined Higher Secondary (10+2) examination for LDC, JSA, and DEO posts across Tier 1, Tier 2, and Skill/Typing test.')
where slug = 'ssc-chsl';

insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'English Language', 'english-language', 25, 50, 1
from public.exams e
where e.slug = 'ssc-chsl'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'english-language' or lower(s.name) = lower('English Language'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General Intelligence & Reasoning', 'general-intelligence-reasoning', 25, 50, 2
from public.exams e
where e.slug = 'ssc-chsl'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'general-intelligence-reasoning' or lower(s.name) = lower('General Intelligence & Reasoning'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Quantitative Aptitude', 'quantitative-aptitude', 25, 50, 3
from public.exams e
where e.slug = 'ssc-chsl'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'quantitative-aptitude' or lower(s.name) = lower('Quantitative Aptitude'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General Awareness', 'general-awareness', 25, 50, 4
from public.exams e
where e.slug = 'ssc-chsl'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'general-awareness' or lower(s.name) = lower('General Awareness'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Computer Knowledge', 'computer-knowledge', 15, 45, 5
from public.exams e
where e.slug = 'ssc-chsl'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'computer-knowledge' or lower(s.name) = lower('Computer Knowledge'))
  );

insert into public.exams (category_id, name, slug, description, is_active, official_source_url, stages_json, pattern_json, syllabus_json)
select c.id, 'SSC CPO', 'ssc-cpo', 'Sub-Inspector recruitment in Delhi Police and CAPFs across Paper 1, PET/PST, and English-heavy Paper 2.', true, 'https://ssc.gov.in', '["Paper 1 (CBT)","PET / PST","Paper 2 (CBT)"]'::jsonb, '{"questions":100,"marks":100,"duration_minutes":60,"positive_marks":1,"negative_marks":0.25,"negative_label":"-0.25","summary":"Paper 1: 100 Qs · 100M · 60 Min (-0.25) | Paper 2: 160 Qs · 320M · 120 Min (-0.50)"}'::jsonb, '[{"stage":"Paper 1 & 2","subject":"General Intelligence & Reasoning","topics":["Analogy, Classification & Series","Word Building & Coding-Decoding","Address/Date/City Matching","Venn Diagrams & Syllogism","Blood Relations","Arithmetical Reasoning","Space Visualization & Punched Hole","Embedded Figures","Visual Memory"]},{"stage":"Paper 1 & 2","subject":"Quantitative Aptitude","topics":["Number System","Percentage & Ratio","Averages & Interest","Profit, Loss & Discount","Mixture & Partnership","Time & Distance / Work","Algebra & Surds","Geometry & Mensuration 2D/3D","Trigonometry & Heights/Distances","Data Interpretation"]},{"stage":"Paper 1 & 2","subject":"General Knowledge & Awareness","topics":["Current Events","Indian History & Culture","India & World Geography","Economic Scene","Polity & Constitution","Scientific Research & Everyday Science","Environment","Sports, Awards & Books"]},{"stage":"Paper 1 & 2","subject":"English Language & Comprehension","topics":["Error Recognition","Fill in the Blanks","Grammar & Vocabulary","Synonyms & Antonyms","Idioms & Phrases","One-Word Substitution","Voice & Narration","Para Jumbles","Cloze Tests","Reading Comprehension"]}]'::jsonb
from public.exam_categories c
where c.slug = 'ssc'
  and not exists (select 1 from public.exams e where e.slug = 'ssc-cpo');
update public.exams
set
  syllabus_json = case when syllabus_json is null or syllabus_json = '[]'::jsonb then '[{"stage":"Paper 1 & 2","subject":"General Intelligence & Reasoning","topics":["Analogy, Classification & Series","Word Building & Coding-Decoding","Address/Date/City Matching","Venn Diagrams & Syllogism","Blood Relations","Arithmetical Reasoning","Space Visualization & Punched Hole","Embedded Figures","Visual Memory"]},{"stage":"Paper 1 & 2","subject":"Quantitative Aptitude","topics":["Number System","Percentage & Ratio","Averages & Interest","Profit, Loss & Discount","Mixture & Partnership","Time & Distance / Work","Algebra & Surds","Geometry & Mensuration 2D/3D","Trigonometry & Heights/Distances","Data Interpretation"]},{"stage":"Paper 1 & 2","subject":"General Knowledge & Awareness","topics":["Current Events","Indian History & Culture","India & World Geography","Economic Scene","Polity & Constitution","Scientific Research & Everyday Science","Environment","Sports, Awards & Books"]},{"stage":"Paper 1 & 2","subject":"English Language & Comprehension","topics":["Error Recognition","Fill in the Blanks","Grammar & Vocabulary","Synonyms & Antonyms","Idioms & Phrases","One-Word Substitution","Voice & Narration","Para Jumbles","Cloze Tests","Reading Comprehension"]}]'::jsonb else syllabus_json end,
  stages_json = case when stages_json is null or stages_json = '[]'::jsonb then '["Paper 1 (CBT)","PET / PST","Paper 2 (CBT)"]'::jsonb else stages_json end,
  official_source_url = coalesce(nullif(official_source_url, ''), 'https://ssc.gov.in'),
  description = coalesce(nullif(description, ''), 'Sub-Inspector recruitment in Delhi Police and CAPFs across Paper 1, PET/PST, and English-heavy Paper 2.')
where slug = 'ssc-cpo';

insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General Intelligence & Reasoning', 'general-intelligence-reasoning', 25, 25, 1
from public.exams e
where e.slug = 'ssc-cpo'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'general-intelligence-reasoning' or lower(s.name) = lower('General Intelligence & Reasoning'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General Knowledge & Awareness', 'general-knowledge-awareness', 25, 25, 2
from public.exams e
where e.slug = 'ssc-cpo'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'general-knowledge-awareness' or lower(s.name) = lower('General Knowledge & Awareness'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Quantitative Aptitude', 'quantitative-aptitude', 25, 25, 3
from public.exams e
where e.slug = 'ssc-cpo'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'quantitative-aptitude' or lower(s.name) = lower('Quantitative Aptitude'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'English Language & Comprehension', 'english-comprehension', 25, 25, 4
from public.exams e
where e.slug = 'ssc-cpo'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'english-comprehension' or lower(s.name) = lower('English Language & Comprehension'))
  );

insert into public.exams (category_id, name, slug, description, is_active, official_source_url, stages_json, pattern_json, syllabus_json)
select c.id, 'SSC MTS & Havaldar', 'ssc-mts', '10th-level SSC recruitment for Multi-Tasking Staff and Havaldar (CBIC & CBN) with qualifying Session 1 and merit Session 2.', true, 'https://ssc.gov.in', '["Session 1 (Qualifying)","Session 2 (Merit)","PET / PST (Havaldar)"]'::jsonb, '{"questions":90,"marks":270,"duration_minutes":90,"positive_marks":3,"negative_marks":1,"negative_label":"-1 (Session 2)","summary":"S1: 40 Qs / 120M (0 Neg) · S2: 50 Qs / 150M (-1 Neg) · 45m each"}'::jsonb, '[{"stage":"Session 1","subject":"Numerical & Mathematical Ability","topics":["Integers & Whole Numbers","LCM & HCF","Decimals & Fractions","BODMAS & Squares/Square Roots","Percentage & Ratio","Direct & Inverse Proportion","Averages & Simple Interest","Profit, Loss & Discount","Time & Work / Distance","Basic Geometry, Area & Perimeter","Simple Graphs & DI"]},{"stage":"Session 1","subject":"Reasoning Ability & Problem Solving","topics":["Alpha-Numeric Series","Coding-Decoding","Analogy & Direction Sense","Odd One Out","Jumbling & Problem Solving","Non-Verbal Diagram Reasoning","Age, Calendar & Clock"]},{"stage":"Session 2","subject":"General Awareness","topics":["Indian History & Freedom Struggle","Geography","Art & Culture","Civics & Constitution Basics","Basic Economics & Budget","Class 10 General Science","Environmental Studies","Current Affairs, Books & Awards"]},{"stage":"Session 2","subject":"English Language & Comprehension","topics":["Basic Grammar & Vocabulary","Synonyms & Antonyms","Spot the Error","Fill in the Blanks","Spellings","Idioms & One-Word Substitution","Sentence Improvement","Reading Comprehension"]}]'::jsonb
from public.exam_categories c
where c.slug = 'ssc'
  and not exists (select 1 from public.exams e where e.slug = 'ssc-mts');
update public.exams
set
  syllabus_json = case when syllabus_json is null or syllabus_json = '[]'::jsonb then '[{"stage":"Session 1","subject":"Numerical & Mathematical Ability","topics":["Integers & Whole Numbers","LCM & HCF","Decimals & Fractions","BODMAS & Squares/Square Roots","Percentage & Ratio","Direct & Inverse Proportion","Averages & Simple Interest","Profit, Loss & Discount","Time & Work / Distance","Basic Geometry, Area & Perimeter","Simple Graphs & DI"]},{"stage":"Session 1","subject":"Reasoning Ability & Problem Solving","topics":["Alpha-Numeric Series","Coding-Decoding","Analogy & Direction Sense","Odd One Out","Jumbling & Problem Solving","Non-Verbal Diagram Reasoning","Age, Calendar & Clock"]},{"stage":"Session 2","subject":"General Awareness","topics":["Indian History & Freedom Struggle","Geography","Art & Culture","Civics & Constitution Basics","Basic Economics & Budget","Class 10 General Science","Environmental Studies","Current Affairs, Books & Awards"]},{"stage":"Session 2","subject":"English Language & Comprehension","topics":["Basic Grammar & Vocabulary","Synonyms & Antonyms","Spot the Error","Fill in the Blanks","Spellings","Idioms & One-Word Substitution","Sentence Improvement","Reading Comprehension"]}]'::jsonb else syllabus_json end,
  stages_json = case when stages_json is null or stages_json = '[]'::jsonb then '["Session 1 (Qualifying)","Session 2 (Merit)","PET / PST (Havaldar)"]'::jsonb else stages_json end,
  official_source_url = coalesce(nullif(official_source_url, ''), 'https://ssc.gov.in'),
  description = coalesce(nullif(description, ''), '10th-level SSC recruitment for Multi-Tasking Staff and Havaldar (CBIC & CBN) with qualifying Session 1 and merit Session 2.')
where slug = 'ssc-mts';

insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Numerical & Mathematical Ability', 'numerical-mathematical-ability', 20, 60, 1
from public.exams e
where e.slug = 'ssc-mts'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'numerical-mathematical-ability' or lower(s.name) = lower('Numerical & Mathematical Ability'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Reasoning Ability & Problem Solving', 'reasoning-ability', 20, 60, 2
from public.exams e
where e.slug = 'ssc-mts'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'reasoning-ability' or lower(s.name) = lower('Reasoning Ability & Problem Solving'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General Awareness', 'general-awareness', 25, 75, 3
from public.exams e
where e.slug = 'ssc-mts'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'general-awareness' or lower(s.name) = lower('General Awareness'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'English Language & Comprehension', 'english-language', 25, 75, 4
from public.exams e
where e.slug = 'ssc-mts'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'english-language' or lower(s.name) = lower('English Language & Comprehension'))
  );

insert into public.exams (category_id, name, slug, description, is_active, official_source_url, stages_json, pattern_json, syllabus_json)
select c.id, 'SSC GD', 'ssc-gd', 'Constable (GD) examination for CAPFs, SSF, and Assam Rifles featuring CBT, PET/PST, and Medical stages.', true, 'https://ssc.gov.in', '["CBT","PET / PST","Medical Exam"]'::jsonb, '{"questions":80,"marks":160,"duration_minutes":60,"positive_marks":2,"negative_marks":0.25,"negative_label":"-0.25","summary":"80 Qs · 160 Marks · 60 Min · +2 / -0.25 Negative"}'::jsonb, '[{"stage":"CBT","subject":"General Intelligence & Reasoning","topics":["Analogy & Odd One Out","Spatial Visualization","Visual Memory","Blood Relations","Direction Sense","Coding-Decoding","Series","Arithmetical Reasoning","Syllogism & Puzzles","Mirror/Water Images & Paper Folding"]},{"stage":"CBT","subject":"General Knowledge & Awareness","topics":["History & Freedom Movement","India & World Geography","Indian Polity & Constitution","Basic Economy & Budget","General Science","Environment & Culture","Sports, Awards & Current Affairs"]},{"stage":"CBT","subject":"Elementary Mathematics","topics":["Number System","Decimals & Fractions","LCM & HCF","Simplification","Percentage & Ratio","Average","Profit, Loss & Discount","SI & CI","Time & Work / Distance","Mensuration 2D/3D","Basic Algebra, Geometry & DI"]},{"stage":"CBT","subject":"English / Hindi","topics":["Reading Comprehension","Grammar & Vocabulary","Synonyms & Antonyms","Error Spotting","Sentence Correction","Cloze Test","Idioms & Phrases","Hindi: संधि, समास, उपसर्ग-प्रत्यय, पर्यायवाची, विलोम, मुहावरे, शुद्ध वर्तनी, गद्यांश"]}]'::jsonb
from public.exam_categories c
where c.slug = 'ssc'
  and not exists (select 1 from public.exams e where e.slug = 'ssc-gd');
update public.exams
set
  syllabus_json = case when syllabus_json is null or syllabus_json = '[]'::jsonb then '[{"stage":"CBT","subject":"General Intelligence & Reasoning","topics":["Analogy & Odd One Out","Spatial Visualization","Visual Memory","Blood Relations","Direction Sense","Coding-Decoding","Series","Arithmetical Reasoning","Syllogism & Puzzles","Mirror/Water Images & Paper Folding"]},{"stage":"CBT","subject":"General Knowledge & Awareness","topics":["History & Freedom Movement","India & World Geography","Indian Polity & Constitution","Basic Economy & Budget","General Science","Environment & Culture","Sports, Awards & Current Affairs"]},{"stage":"CBT","subject":"Elementary Mathematics","topics":["Number System","Decimals & Fractions","LCM & HCF","Simplification","Percentage & Ratio","Average","Profit, Loss & Discount","SI & CI","Time & Work / Distance","Mensuration 2D/3D","Basic Algebra, Geometry & DI"]},{"stage":"CBT","subject":"English / Hindi","topics":["Reading Comprehension","Grammar & Vocabulary","Synonyms & Antonyms","Error Spotting","Sentence Correction","Cloze Test","Idioms & Phrases","Hindi: संधि, समास, उपसर्ग-प्रत्यय, पर्यायवाची, विलोम, मुहावरे, शुद्ध वर्तनी, गद्यांश"]}]'::jsonb else syllabus_json end,
  stages_json = case when stages_json is null or stages_json = '[]'::jsonb then '["CBT","PET / PST","Medical Exam"]'::jsonb else stages_json end,
  official_source_url = coalesce(nullif(official_source_url, ''), 'https://ssc.gov.in'),
  description = coalesce(nullif(description, ''), 'Constable (GD) examination for CAPFs, SSF, and Assam Rifles featuring CBT, PET/PST, and Medical stages.')
where slug = 'ssc-gd';

insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General Intelligence & Reasoning', 'general-intelligence-reasoning', 20, 40, 1
from public.exams e
where e.slug = 'ssc-gd'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'general-intelligence-reasoning' or lower(s.name) = lower('General Intelligence & Reasoning'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General Knowledge & Awareness', 'general-knowledge-awareness', 20, 40, 2
from public.exams e
where e.slug = 'ssc-gd'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'general-knowledge-awareness' or lower(s.name) = lower('General Knowledge & Awareness'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Elementary Mathematics', 'elementary-mathematics', 20, 40, 3
from public.exams e
where e.slug = 'ssc-gd'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'elementary-mathematics' or lower(s.name) = lower('Elementary Mathematics'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'English Language', 'english-language', 20, 40, 4
from public.exams e
where e.slug = 'ssc-gd'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'english-language' or lower(s.name) = lower('English Language'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Hindi Language', 'hindi-language', 20, 40, 5
from public.exams e
where e.slug = 'ssc-gd'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'hindi-language' or lower(s.name) = lower('Hindi Language'))
  );

insert into public.exams (category_id, name, slug, description, is_active, official_source_url, stages_json, pattern_json, syllabus_json)
select c.id, 'SSC Stenographer (Grade C & D)', 'ssc-stenographer', '12th-level CBT recruitment for Stenographer Grade C & D with 50% English weightage and no Mathematics section.', true, 'https://ssc.gov.in', '["CBT (200 Qs)","Shorthand Skill Test"]'::jsonb, '{"questions":200,"marks":200,"duration_minutes":120,"positive_marks":1,"negative_marks":0.25,"negative_label":"-0.25","summary":"200 Qs (50 Reas + 50 GA + 100 Eng) · 200M · 120 Min · -0.25"}'::jsonb, '[{"stage":"CBT","subject":"General Intelligence & Reasoning","topics":["Analogy & Classification","Matrix Coding-Decoding","Missing Term & Alphabet Series","Blood Relations","Space Visualization","Problem Solving & Decision Making","Visual Memory"]},{"stage":"CBT","subject":"General Awareness","topics":["Indian & World History","Geography","Polity & Constitution","Economics","General Science & Environment","Culture, Current Affairs & Static GK"]},{"stage":"CBT","subject":"English Language & Comprehension","topics":["Error Spotting","Fill in the Blanks","Sentence Improvement","Direct & Indirect Speech","Active & Passive Voice","Para Jumbles","Synonyms & Antonyms","Idioms & One-Word Substitution","Spellings","Cloze Test & RC"]}]'::jsonb
from public.exam_categories c
where c.slug = 'ssc'
  and not exists (select 1 from public.exams e where e.slug = 'ssc-stenographer');
update public.exams
set
  syllabus_json = case when syllabus_json is null or syllabus_json = '[]'::jsonb then '[{"stage":"CBT","subject":"General Intelligence & Reasoning","topics":["Analogy & Classification","Matrix Coding-Decoding","Missing Term & Alphabet Series","Blood Relations","Space Visualization","Problem Solving & Decision Making","Visual Memory"]},{"stage":"CBT","subject":"General Awareness","topics":["Indian & World History","Geography","Polity & Constitution","Economics","General Science & Environment","Culture, Current Affairs & Static GK"]},{"stage":"CBT","subject":"English Language & Comprehension","topics":["Error Spotting","Fill in the Blanks","Sentence Improvement","Direct & Indirect Speech","Active & Passive Voice","Para Jumbles","Synonyms & Antonyms","Idioms & One-Word Substitution","Spellings","Cloze Test & RC"]}]'::jsonb else syllabus_json end,
  stages_json = case when stages_json is null or stages_json = '[]'::jsonb then '["CBT (200 Qs)","Shorthand Skill Test"]'::jsonb else stages_json end,
  official_source_url = coalesce(nullif(official_source_url, ''), 'https://ssc.gov.in'),
  description = coalesce(nullif(description, ''), '12th-level CBT recruitment for Stenographer Grade C & D with 50% English weightage and no Mathematics section.')
where slug = 'ssc-stenographer';

insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General Intelligence & Reasoning', 'general-intelligence-reasoning', 50, 50, 1
from public.exams e
where e.slug = 'ssc-stenographer'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'general-intelligence-reasoning' or lower(s.name) = lower('General Intelligence & Reasoning'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General Awareness', 'general-awareness', 50, 50, 2
from public.exams e
where e.slug = 'ssc-stenographer'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'general-awareness' or lower(s.name) = lower('General Awareness'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'English Language & Comprehension', 'english-comprehension', 100, 100, 3
from public.exams e
where e.slug = 'ssc-stenographer'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'english-comprehension' or lower(s.name) = lower('English Language & Comprehension'))
  );

insert into public.exams (category_id, name, slug, description, is_active, official_source_url, stages_json, pattern_json, syllabus_json)
select c.id, 'SSC JE', 'ssc-je', 'Junior Engineer recruitment for Civil, Electrical, and Mechanical disciplines across Paper 1 and Paper 2 CBT.', true, 'https://ssc.gov.in', '["Paper 1 (CBT)","Paper 2 (Technical CBT)"]'::jsonb, '{"questions":200,"marks":200,"duration_minutes":120,"positive_marks":1,"negative_marks":0.25,"negative_label":"-0.25","summary":"Paper 1: 200 Qs (50 Reas + 50 GA + 100 Tech) · 200M · 120m | Paper 2: 100 Qs / 300M"}'::jsonb, '[{"stage":"Paper 1","subject":"Non-Tech (Reasoning & GA)","topics":["Analogies & Series","Spatial Visualization","Coding-Decoding","Decision Making","History, Culture & Geography","Economy & Polity","Scientific Research & Current Affairs"]},{"stage":"Paper 1 & 2","subject":"Civil & Structural Engineering","topics":["Building Materials","Estimating, Costing & Valuation","Surveying","Soil Mechanics","Hydraulics & Irrigation","Transportation Engineering","Environmental Engineering","Theory of Structures, Concrete, RCC & Steel Design"]},{"stage":"Paper 1 & 2","subject":"Electrical Engineering","topics":["Circuit Laws & AC Fundamentals","Magnetic Circuits","Measurements & Instruments","Electrical Machines & Transformers","Generation, Transmission & Distribution","Utilization & Estimation","Basic Electronics"]},{"stage":"Paper 1 & 2","subject":"Mechanical Engineering","topics":["Theory of Machines & Design","Engineering Mechanics & SOM","Thermodynamics & Boilers","IC Engines","Refrigeration & Compressors","Fluid Mechanics & Hydraulic Machines","Production Engineering & Casting"]}]'::jsonb
from public.exam_categories c
where c.slug = 'ssc'
  and not exists (select 1 from public.exams e where e.slug = 'ssc-je');
update public.exams
set
  syllabus_json = case when syllabus_json is null or syllabus_json = '[]'::jsonb then '[{"stage":"Paper 1","subject":"Non-Tech (Reasoning & GA)","topics":["Analogies & Series","Spatial Visualization","Coding-Decoding","Decision Making","History, Culture & Geography","Economy & Polity","Scientific Research & Current Affairs"]},{"stage":"Paper 1 & 2","subject":"Civil & Structural Engineering","topics":["Building Materials","Estimating, Costing & Valuation","Surveying","Soil Mechanics","Hydraulics & Irrigation","Transportation Engineering","Environmental Engineering","Theory of Structures, Concrete, RCC & Steel Design"]},{"stage":"Paper 1 & 2","subject":"Electrical Engineering","topics":["Circuit Laws & AC Fundamentals","Magnetic Circuits","Measurements & Instruments","Electrical Machines & Transformers","Generation, Transmission & Distribution","Utilization & Estimation","Basic Electronics"]},{"stage":"Paper 1 & 2","subject":"Mechanical Engineering","topics":["Theory of Machines & Design","Engineering Mechanics & SOM","Thermodynamics & Boilers","IC Engines","Refrigeration & Compressors","Fluid Mechanics & Hydraulic Machines","Production Engineering & Casting"]}]'::jsonb else syllabus_json end,
  stages_json = case when stages_json is null or stages_json = '[]'::jsonb then '["Paper 1 (CBT)","Paper 2 (Technical CBT)"]'::jsonb else stages_json end,
  official_source_url = coalesce(nullif(official_source_url, ''), 'https://ssc.gov.in'),
  description = coalesce(nullif(description, ''), 'Junior Engineer recruitment for Civil, Electrical, and Mechanical disciplines across Paper 1 and Paper 2 CBT.')
where slug = 'ssc-je';

insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General Intelligence & Reasoning', 'general-intelligence-reasoning', 50, 50, 1
from public.exams e
where e.slug = 'ssc-je'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'general-intelligence-reasoning' or lower(s.name) = lower('General Intelligence & Reasoning'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General Awareness', 'general-awareness', 50, 50, 2
from public.exams e
where e.slug = 'ssc-je'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'general-awareness' or lower(s.name) = lower('General Awareness'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Civil & Structural Engineering', 'civil-engineering', 100, 100, 3
from public.exams e
where e.slug = 'ssc-je'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'civil-engineering' or lower(s.name) = lower('Civil & Structural Engineering'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Electrical Engineering', 'electrical-engineering', 100, 100, 4
from public.exams e
where e.slug = 'ssc-je'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'electrical-engineering' or lower(s.name) = lower('Electrical Engineering'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Mechanical Engineering', 'mechanical-engineering', 100, 100, 5
from public.exams e
where e.slug = 'ssc-je'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'mechanical-engineering' or lower(s.name) = lower('Mechanical Engineering'))
  );

insert into public.exams (category_id, name, slug, description, is_active, official_source_url, stages_json, pattern_json, syllabus_json)
select c.id, 'SSC Selection Post (Phase XIII/XIV)', 'ssc-selection-post', 'Single-CBT recruitment across Matriculation (10th), Higher Secondary (10+2), and Graduation post levels.', true, 'https://ssc.gov.in', '["CBT (100 Qs)","Document Scrutiny & Skill Test"]'::jsonb, '{"questions":100,"marks":200,"duration_minutes":60,"positive_marks":2,"negative_marks":0.5,"negative_label":"-0.50","summary":"100 Qs · 200 Marks · 60 Min (15m/sec) · +2 / -0.50"}'::jsonb, '[{"stage":"CBT","subject":"General Intelligence","topics":["Verbal & Non-Verbal Reasoning","Series & Analogies","Venn Diagrams","Punched Hole & Space Orientation","Coding-Decoding & Syllogism"]},{"stage":"CBT","subject":"Quantitative Aptitude","topics":["Number System & Arithmetic","Percentage, Ratio & Average","Interest, Profit/Loss & Discount","Time & Work / Distance","Algebra, Geometry, Mensuration & Trigonometry (10+2 / Grad)","Statistical Charts"]},{"stage":"CBT","subject":"English Language","topics":["Grammar & Vocabulary","Synonyms & Antonyms","Error Spotting","Sentence Improvement","Comprehension & Cloze"]},{"stage":"CBT","subject":"General Awareness","topics":["History, Geography & Culture","Polity & Economy","Everyday Science","Current Events & Static GK"]}]'::jsonb
from public.exam_categories c
where c.slug = 'ssc'
  and not exists (select 1 from public.exams e where e.slug = 'ssc-selection-post');
update public.exams
set
  syllabus_json = case when syllabus_json is null or syllabus_json = '[]'::jsonb then '[{"stage":"CBT","subject":"General Intelligence","topics":["Verbal & Non-Verbal Reasoning","Series & Analogies","Venn Diagrams","Punched Hole & Space Orientation","Coding-Decoding & Syllogism"]},{"stage":"CBT","subject":"Quantitative Aptitude","topics":["Number System & Arithmetic","Percentage, Ratio & Average","Interest, Profit/Loss & Discount","Time & Work / Distance","Algebra, Geometry, Mensuration & Trigonometry (10+2 / Grad)","Statistical Charts"]},{"stage":"CBT","subject":"English Language","topics":["Grammar & Vocabulary","Synonyms & Antonyms","Error Spotting","Sentence Improvement","Comprehension & Cloze"]},{"stage":"CBT","subject":"General Awareness","topics":["History, Geography & Culture","Polity & Economy","Everyday Science","Current Events & Static GK"]}]'::jsonb else syllabus_json end,
  stages_json = case when stages_json is null or stages_json = '[]'::jsonb then '["CBT (100 Qs)","Document Scrutiny & Skill Test"]'::jsonb else stages_json end,
  official_source_url = coalesce(nullif(official_source_url, ''), 'https://ssc.gov.in'),
  description = coalesce(nullif(description, ''), 'Single-CBT recruitment across Matriculation (10th), Higher Secondary (10+2), and Graduation post levels.')
where slug = 'ssc-selection-post';

insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General Intelligence', 'general-intelligence', 25, 50, 1
from public.exams e
where e.slug = 'ssc-selection-post'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'general-intelligence' or lower(s.name) = lower('General Intelligence'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General Awareness', 'general-awareness', 25, 50, 2
from public.exams e
where e.slug = 'ssc-selection-post'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'general-awareness' or lower(s.name) = lower('General Awareness'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Quantitative Aptitude', 'quantitative-aptitude', 25, 50, 3
from public.exams e
where e.slug = 'ssc-selection-post'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'quantitative-aptitude' or lower(s.name) = lower('Quantitative Aptitude'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'English Language', 'english-language', 25, 50, 4
from public.exams e
where e.slug = 'ssc-selection-post'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'english-language' or lower(s.name) = lower('English Language'))
  );

insert into public.exams (category_id, name, slug, description, is_active, official_source_url, stages_json, pattern_json, syllabus_json)
select c.id, 'SSC JHT / CHT', 'ssc-jht-cht', 'Combined Hindi Translators exam covering degree-level General Hindi, General English, translation, and essay writing.', true, 'https://ssc.gov.in', '["Paper 1 (Objective CBT)","Paper 2 (Descriptive Translation & Essay)"]'::jsonb, '{"questions":200,"marks":200,"duration_minutes":120,"positive_marks":1,"negative_marks":0.25,"negative_label":"-0.25","summary":"Paper 1: 200 MCQs (100 HI + 100 EN) · 120m (-0.25) | Paper 2: Translation & Essays"}'::jsonb, '[{"stage":"Paper 1","subject":"General Hindi & General English","topics":["Grammar & Syntax","Correct Word Usage","Idioms & Phrases","Sentence Correction & Error Detection","Synonyms & Antonyms","Spelling & Comprehension"]},{"stage":"Paper 2","subject":"Translation & Essay","topics":["Hindi to English Passage Translation","English to Hindi Passage Translation","Hindi Essay","English Essay"]}]'::jsonb
from public.exam_categories c
where c.slug = 'ssc'
  and not exists (select 1 from public.exams e where e.slug = 'ssc-jht-cht');
update public.exams
set
  syllabus_json = case when syllabus_json is null or syllabus_json = '[]'::jsonb then '[{"stage":"Paper 1","subject":"General Hindi & General English","topics":["Grammar & Syntax","Correct Word Usage","Idioms & Phrases","Sentence Correction & Error Detection","Synonyms & Antonyms","Spelling & Comprehension"]},{"stage":"Paper 2","subject":"Translation & Essay","topics":["Hindi to English Passage Translation","English to Hindi Passage Translation","Hindi Essay","English Essay"]}]'::jsonb else syllabus_json end,
  stages_json = case when stages_json is null or stages_json = '[]'::jsonb then '["Paper 1 (Objective CBT)","Paper 2 (Descriptive Translation & Essay)"]'::jsonb else stages_json end,
  official_source_url = coalesce(nullif(official_source_url, ''), 'https://ssc.gov.in'),
  description = coalesce(nullif(description, ''), 'Combined Hindi Translators exam covering degree-level General Hindi, General English, translation, and essay writing.')
where slug = 'ssc-jht-cht';

insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General Hindi', 'general-hindi', 100, 100, 1
from public.exams e
where e.slug = 'ssc-jht-cht'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'general-hindi' or lower(s.name) = lower('General Hindi'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General English', 'general-english', 100, 100, 2
from public.exams e
where e.slug = 'ssc-jht-cht'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'general-english' or lower(s.name) = lower('General English'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Translation & Essay (Paper II)', 'translation-essay', 4, 200, 3
from public.exams e
where e.slug = 'ssc-jht-cht'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'translation-essay' or lower(s.name) = lower('Translation & Essay (Paper II)'))
  );

-- Category: Police (police)
insert into public.exam_categories (name, slug, display_order)
select 'Police', 'police', 2
where not exists (select 1 from public.exam_categories where slug = 'police');

insert into public.exams (category_id, name, slug, description, is_active, official_source_url, stages_json, pattern_json, syllabus_json)
select c.id, 'UP Police Constable', 'up-police', 'UPPRPB Constable recruitment covering General Knowledge, General Hindi, Numerical Ability, and Mental Aptitude/IQ.', true, 'https://uppbpb.gov.in', '["Written Exam (OMR)","DV / PST","PET"]'::jsonb, '{"questions":150,"marks":300,"duration_minutes":120,"positive_marks":2,"negative_marks":0.5,"negative_label":"-0.50","summary":"150 Qs · 300 Marks · 120 Min · +2 / -0.50 (verify CEN)"}'::jsonb, '[{"stage":"Written","subject":"General Hindi","topics":["वर्णमाला व तत्सम-तद्भव","पर्यायवाची व विलोम","अनेकार्थक व एक शब्द","संधि व समास","उपसर्ग व प्रत्यय","कारक, सर्वनाम, विशेषण, क्रिया, काल","मुहावरे व लोकोक्तियाँ","रस, छंद व अलंकार","अपठित गद्यांश","कवि एवं रचनाएँ"]},{"stage":"Written","subject":"General Knowledge","topics":["Indian History & National Movement","Geography & UP Special","Indian Constitution & Economy","General Science","Current Affairs"]},{"stage":"Written","subject":"Numerical & Mental Ability","topics":["Number System & Simplification","HCF/LCM","Percentage & Ratio","Profit, Loss & Discount","SI & CI","Partnership & Average","Time & Work / Distance","DI & Mensuration"]},{"stage":"Written","subject":"Mental Aptitude & Reasoning","topics":["Public Interest & Law & Order","Police System & Rule of Law","Series & Coding-Decoding","Blood Relations & Directions","Venn Diagrams & Syllogism","Clocks, Calendars & Non-Verbal"]}]'::jsonb
from public.exam_categories c
where c.slug = 'police'
  and not exists (select 1 from public.exams e where e.slug = 'up-police');
update public.exams
set
  syllabus_json = case when syllabus_json is null or syllabus_json = '[]'::jsonb then '[{"stage":"Written","subject":"General Hindi","topics":["वर्णमाला व तत्सम-तद्भव","पर्यायवाची व विलोम","अनेकार्थक व एक शब्द","संधि व समास","उपसर्ग व प्रत्यय","कारक, सर्वनाम, विशेषण, क्रिया, काल","मुहावरे व लोकोक्तियाँ","रस, छंद व अलंकार","अपठित गद्यांश","कवि एवं रचनाएँ"]},{"stage":"Written","subject":"General Knowledge","topics":["Indian History & National Movement","Geography & UP Special","Indian Constitution & Economy","General Science","Current Affairs"]},{"stage":"Written","subject":"Numerical & Mental Ability","topics":["Number System & Simplification","HCF/LCM","Percentage & Ratio","Profit, Loss & Discount","SI & CI","Partnership & Average","Time & Work / Distance","DI & Mensuration"]},{"stage":"Written","subject":"Mental Aptitude & Reasoning","topics":["Public Interest & Law & Order","Police System & Rule of Law","Series & Coding-Decoding","Blood Relations & Directions","Venn Diagrams & Syllogism","Clocks, Calendars & Non-Verbal"]}]'::jsonb else syllabus_json end,
  stages_json = case when stages_json is null or stages_json = '[]'::jsonb then '["Written Exam (OMR)","DV / PST","PET"]'::jsonb else stages_json end,
  official_source_url = coalesce(nullif(official_source_url, ''), 'https://uppbpb.gov.in'),
  description = coalesce(nullif(description, ''), 'UPPRPB Constable recruitment covering General Knowledge, General Hindi, Numerical Ability, and Mental Aptitude/IQ.')
where slug = 'up-police';

insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General Knowledge', 'general-knowledge', 38, 76, 1
from public.exams e
where e.slug = 'up-police'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'general-knowledge' or lower(s.name) = lower('General Knowledge'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General Hindi', 'general-hindi', 37, 74, 2
from public.exams e
where e.slug = 'up-police'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'general-hindi' or lower(s.name) = lower('General Hindi'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Numerical & Mental Ability', 'numerical-mental-ability', 38, 76, 3
from public.exams e
where e.slug = 'up-police'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'numerical-mental-ability' or lower(s.name) = lower('Numerical & Mental Ability'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Mental Aptitude & Reasoning', 'mental-aptitude-reasoning', 37, 74, 4
from public.exams e
where e.slug = 'up-police'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'mental-aptitude-reasoning' or lower(s.name) = lower('Mental Aptitude & Reasoning'))
  );

insert into public.exams (category_id, name, slug, description, is_active, official_source_url, stages_json, pattern_json, syllabus_json)
select c.id, 'UP Police SI / Daroga', 'up-police-si', 'UPPRPB Sub-Inspector exam featuring General Hindi, Mool Vidhi/Constitution, Numerical Ability, and Mental Aptitude with no negative marking.', true, 'https://uppbpb.gov.in', '["Online Written Exam","DV / PST","PET"]'::jsonb, '{"questions":160,"marks":400,"duration_minutes":120,"positive_marks":2.5,"negative_marks":0,"negative_label":"No Negative","summary":"160 Qs · 400M · 120 Min · No Neg. (35% Sec / 50% Overall)"}'::jsonb, '[{"stage":"Written","subject":"Mool Vidhi & Constitution","topics":["BNS / BNSS / BSA Basics","Crime against Women & Children","SC/ST Act","Motor Vehicles Act","Cyber Crime & RTI","Fundamental Rights, DPSP, Parliament & Judiciary","UP Special GK"]},{"stage":"Written","subject":"General Hindi","topics":["हिंदी व्याकरण","तत्सम-तद्भव, संधि, समास","रस, छंद, अलंकार","मुहावरे व लोकोक्तियाँ","साहित्य अकादमी, कवि एवं रचनाएँ","अपठित बोध"]},{"stage":"Written","subject":"Numerical & Mental Ability","topics":["Arithmetic","Installment CI","Probability & P&C","DI Tables & Mensuration 3D"]},{"stage":"Written","subject":"Mental Aptitude / IQ & Reasoning","topics":["Police Ethics & Rule of Law","Data Sufficiency","Decision Making","Puzzles & Input-Output","Coding-Decoding & Syllogism"]}]'::jsonb
from public.exam_categories c
where c.slug = 'police'
  and not exists (select 1 from public.exams e where e.slug = 'up-police-si');
update public.exams
set
  syllabus_json = case when syllabus_json is null or syllabus_json = '[]'::jsonb then '[{"stage":"Written","subject":"Mool Vidhi & Constitution","topics":["BNS / BNSS / BSA Basics","Crime against Women & Children","SC/ST Act","Motor Vehicles Act","Cyber Crime & RTI","Fundamental Rights, DPSP, Parliament & Judiciary","UP Special GK"]},{"stage":"Written","subject":"General Hindi","topics":["हिंदी व्याकरण","तत्सम-तद्भव, संधि, समास","रस, छंद, अलंकार","मुहावरे व लोकोक्तियाँ","साहित्य अकादमी, कवि एवं रचनाएँ","अपठित बोध"]},{"stage":"Written","subject":"Numerical & Mental Ability","topics":["Arithmetic","Installment CI","Probability & P&C","DI Tables & Mensuration 3D"]},{"stage":"Written","subject":"Mental Aptitude / IQ & Reasoning","topics":["Police Ethics & Rule of Law","Data Sufficiency","Decision Making","Puzzles & Input-Output","Coding-Decoding & Syllogism"]}]'::jsonb else syllabus_json end,
  stages_json = case when stages_json is null or stages_json = '[]'::jsonb then '["Online Written Exam","DV / PST","PET"]'::jsonb else stages_json end,
  official_source_url = coalesce(nullif(official_source_url, ''), 'https://uppbpb.gov.in'),
  description = coalesce(nullif(description, ''), 'UPPRPB Sub-Inspector exam featuring General Hindi, Mool Vidhi/Constitution, Numerical Ability, and Mental Aptitude with no negative marking.')
where slug = 'up-police-si';

insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General Hindi', 'general-hindi', 40, 100, 1
from public.exams e
where e.slug = 'up-police-si'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'general-hindi' or lower(s.name) = lower('General Hindi'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Law / Constitution & GK', 'law-constitution-gk', 40, 100, 2
from public.exams e
where e.slug = 'up-police-si'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'law-constitution-gk' or lower(s.name) = lower('Law / Constitution & GK'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Numerical & Mental Ability', 'numerical-mental-ability', 40, 100, 3
from public.exams e
where e.slug = 'up-police-si'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'numerical-mental-ability' or lower(s.name) = lower('Numerical & Mental Ability'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Mental Aptitude / IQ & Reasoning', 'mental-aptitude-iq-reasoning', 40, 100, 4
from public.exams e
where e.slug = 'up-police-si'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'mental-aptitude-iq-reasoning' or lower(s.name) = lower('Mental Aptitude / IQ & Reasoning'))
  );

insert into public.exams (category_id, name, slug, description, is_active, official_source_url, stages_json, pattern_json, syllabus_json)
select c.id, 'Delhi Police Constable (Executive)', 'delhi-police-constable', 'SSC-conducted Delhi Police Constable Executive CBT with 50% General Awareness weightage and mandatory LMV licence for males.', true, 'https://ssc.gov.in', '["CBT (100 Qs)","PE & MT"]'::jsonb, '{"questions":100,"marks":100,"duration_minutes":90,"positive_marks":1,"negative_marks":0.25,"negative_label":"-0.25","summary":"100 Qs (50 GA, 25 Reas, 15 Maths, 10 Comp) · 100M · 90m · -0.25"}'::jsonb, '[{"stage":"CBT","subject":"General Knowledge & Current Affairs","topics":["Art & Culture","History & Polity Amendments","Geography & Science","6-Month Current Affairs","Static GK"]},{"stage":"CBT","subject":"Reasoning & Numerical Ability","topics":["Verbal & Non-Verbal Reasoning","Coding-Decoding & Paper Folding","Number System & HCF/LCM","Percentage, Ratio, Profit/Loss","SI/CI, Time & Work/Distance"]},{"stage":"CBT","subject":"Computer Fundamentals","topics":["MS Word Formatting","MS Excel Formulas & Cells","Email Basics","Internet, WWW & Browsers"]}]'::jsonb
from public.exam_categories c
where c.slug = 'police'
  and not exists (select 1 from public.exams e where e.slug = 'delhi-police-constable');
update public.exams
set
  syllabus_json = case when syllabus_json is null or syllabus_json = '[]'::jsonb then '[{"stage":"CBT","subject":"General Knowledge & Current Affairs","topics":["Art & Culture","History & Polity Amendments","Geography & Science","6-Month Current Affairs","Static GK"]},{"stage":"CBT","subject":"Reasoning & Numerical Ability","topics":["Verbal & Non-Verbal Reasoning","Coding-Decoding & Paper Folding","Number System & HCF/LCM","Percentage, Ratio, Profit/Loss","SI/CI, Time & Work/Distance"]},{"stage":"CBT","subject":"Computer Fundamentals","topics":["MS Word Formatting","MS Excel Formulas & Cells","Email Basics","Internet, WWW & Browsers"]}]'::jsonb else syllabus_json end,
  stages_json = case when stages_json is null or stages_json = '[]'::jsonb then '["CBT (100 Qs)","PE & MT"]'::jsonb else stages_json end,
  official_source_url = coalesce(nullif(official_source_url, ''), 'https://ssc.gov.in'),
  description = coalesce(nullif(description, ''), 'SSC-conducted Delhi Police Constable Executive CBT with 50% General Awareness weightage and mandatory LMV licence for males.')
where slug = 'delhi-police-constable';

insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General Knowledge & Current Affairs', 'general-knowledge-ca', 50, 50, 1
from public.exams e
where e.slug = 'delhi-police-constable'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'general-knowledge-ca' or lower(s.name) = lower('General Knowledge & Current Affairs'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Reasoning', 'reasoning', 25, 25, 2
from public.exams e
where e.slug = 'delhi-police-constable'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'reasoning' or lower(s.name) = lower('Reasoning'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Numerical Ability', 'numerical-ability', 15, 15, 3
from public.exams e
where e.slug = 'delhi-police-constable'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'numerical-ability' or lower(s.name) = lower('Numerical Ability'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Computer Fundamentals', 'computer-fundamentals', 10, 10, 4
from public.exams e
where e.slug = 'delhi-police-constable'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'computer-fundamentals' or lower(s.name) = lower('Computer Fundamentals'))
  );

insert into public.exams (category_id, name, slug, description, is_active, official_source_url, stages_json, pattern_json, syllabus_json)
select c.id, 'Delhi Police Head Constable (Ministerial)', 'delhi-police-hcm', 'Delhi Police Head Constable (Ministerial) CBT covering GA, Maths, Reasoning, English, and Computer plus Typing Test.', true, 'https://ssc.gov.in', '["CBT (100 Qs)","PE & MT","Typing Test (25M)"]'::jsonb, '{"questions":100,"marks":100,"duration_minutes":90,"positive_marks":1,"negative_marks":0.25,"negative_label":"-0.25 / -0.50*","summary":"100 Qs (20 GA, 20 Maths, 25 Reas, 25 Eng, 10 Comp) · 100M · 90m"}'::jsonb, '[{"stage":"CBT","subject":"Quantitative Aptitude","topics":["Arithmetic","Algebra & Geometry","Trigonometry","Mensuration 2D/3D","Histogram, Bar & Pie DI"]},{"stage":"CBT","subject":"English Language","topics":["Spotting Errors","Fill in the Blanks","Synonyms & Antonyms","Idioms & One-Word","Voice & Narration","Cloze & RC"]},{"stage":"CBT","subject":"Reasoning & Computer","topics":["Figural Series & Embedded Figures","Address/Date Matching","MS Word, MS Excel, Email & WWW"]}]'::jsonb
from public.exam_categories c
where c.slug = 'police'
  and not exists (select 1 from public.exams e where e.slug = 'delhi-police-hcm');
update public.exams
set
  syllabus_json = case when syllabus_json is null or syllabus_json = '[]'::jsonb then '[{"stage":"CBT","subject":"Quantitative Aptitude","topics":["Arithmetic","Algebra & Geometry","Trigonometry","Mensuration 2D/3D","Histogram, Bar & Pie DI"]},{"stage":"CBT","subject":"English Language","topics":["Spotting Errors","Fill in the Blanks","Synonyms & Antonyms","Idioms & One-Word","Voice & Narration","Cloze & RC"]},{"stage":"CBT","subject":"Reasoning & Computer","topics":["Figural Series & Embedded Figures","Address/Date Matching","MS Word, MS Excel, Email & WWW"]}]'::jsonb else syllabus_json end,
  stages_json = case when stages_json is null or stages_json = '[]'::jsonb then '["CBT (100 Qs)","PE & MT","Typing Test (25M)"]'::jsonb else stages_json end,
  official_source_url = coalesce(nullif(official_source_url, ''), 'https://ssc.gov.in'),
  description = coalesce(nullif(description, ''), 'Delhi Police Head Constable (Ministerial) CBT covering GA, Maths, Reasoning, English, and Computer plus Typing Test.')
where slug = 'delhi-police-hcm';

insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General Awareness', 'general-awareness', 20, 20, 1
from public.exams e
where e.slug = 'delhi-police-hcm'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'general-awareness' or lower(s.name) = lower('General Awareness'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Quantitative Aptitude', 'quantitative-aptitude', 20, 20, 2
from public.exams e
where e.slug = 'delhi-police-hcm'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'quantitative-aptitude' or lower(s.name) = lower('Quantitative Aptitude'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General Intelligence & Reasoning', 'general-intelligence-reasoning', 25, 25, 3
from public.exams e
where e.slug = 'delhi-police-hcm'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'general-intelligence-reasoning' or lower(s.name) = lower('General Intelligence & Reasoning'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'English Language', 'english-language', 25, 25, 4
from public.exams e
where e.slug = 'delhi-police-hcm'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'english-language' or lower(s.name) = lower('English Language'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Computer Fundamentals', 'computer-fundamentals', 10, 10, 5
from public.exams e
where e.slug = 'delhi-police-hcm'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'computer-fundamentals' or lower(s.name) = lower('Computer Fundamentals'))
  );

insert into public.exams (category_id, name, slug, description, is_active, official_source_url, stages_json, pattern_json, syllabus_json)
select c.id, 'Delhi Police HC (AWO / TPO)', 'delhi-police-awo-tpo', 'Assistant Wireless Operator / Tele-Printer Operator exam replacing English with General Science (25 Marks).', true, 'https://ssc.gov.in', '["CBT (100 Qs)","PE & MT","Trade Test"]'::jsonb, '{"questions":100,"marks":100,"duration_minutes":90,"positive_marks":1,"negative_marks":0,"negative_label":"As per notice","summary":"100 Qs (20 GA, 25 Sci, 25 Maths, 20 Reas, 10 Comp) · 100M · 90m"}'::jsonb, '[{"stage":"CBT","subject":"General Science","topics":["Physics Fundamentals","Electricity & Magnetism","Optics & Waves","Chemistry Basics","Matter & Reactions"]},{"stage":"CBT","subject":"Mathematics & Reasoning","topics":["Arithmetic","Algebra, Geometry & Mensuration","Trigonometry & DI","Verbal & Non-Verbal Reasoning"]},{"stage":"CBT","subject":"Computer Fundamentals","topics":["MS Word & Excel","Internet, WWW & Email"]}]'::jsonb
from public.exam_categories c
where c.slug = 'police'
  and not exists (select 1 from public.exams e where e.slug = 'delhi-police-awo-tpo');
update public.exams
set
  syllabus_json = case when syllabus_json is null or syllabus_json = '[]'::jsonb then '[{"stage":"CBT","subject":"General Science","topics":["Physics Fundamentals","Electricity & Magnetism","Optics & Waves","Chemistry Basics","Matter & Reactions"]},{"stage":"CBT","subject":"Mathematics & Reasoning","topics":["Arithmetic","Algebra, Geometry & Mensuration","Trigonometry & DI","Verbal & Non-Verbal Reasoning"]},{"stage":"CBT","subject":"Computer Fundamentals","topics":["MS Word & Excel","Internet, WWW & Email"]}]'::jsonb else syllabus_json end,
  stages_json = case when stages_json is null or stages_json = '[]'::jsonb then '["CBT (100 Qs)","PE & MT","Trade Test"]'::jsonb else stages_json end,
  official_source_url = coalesce(nullif(official_source_url, ''), 'https://ssc.gov.in'),
  description = coalesce(nullif(description, ''), 'Assistant Wireless Operator / Tele-Printer Operator exam replacing English with General Science (25 Marks).')
where slug = 'delhi-police-awo-tpo';

insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General Awareness', 'general-awareness', 20, 20, 1
from public.exams e
where e.slug = 'delhi-police-awo-tpo'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'general-awareness' or lower(s.name) = lower('General Awareness'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General Science', 'general-science', 25, 25, 2
from public.exams e
where e.slug = 'delhi-police-awo-tpo'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'general-science' or lower(s.name) = lower('General Science'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Mathematics', 'mathematics', 25, 25, 3
from public.exams e
where e.slug = 'delhi-police-awo-tpo'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'mathematics' or lower(s.name) = lower('Mathematics'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Reasoning', 'reasoning', 20, 20, 4
from public.exams e
where e.slug = 'delhi-police-awo-tpo'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'reasoning' or lower(s.name) = lower('Reasoning'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Computer Fundamentals', 'computer-fundamentals', 10, 10, 5
from public.exams e
where e.slug = 'delhi-police-awo-tpo'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'computer-fundamentals' or lower(s.name) = lower('Computer Fundamentals'))
  );

insert into public.exams (category_id, name, slug, description, is_active, official_source_url, stages_json, pattern_json, syllabus_json)
select c.id, 'Bihar Police SI (BPSSC)', 'bihar-police-si', 'BPSSC Daroga three-stage officer exam: Prelims GK screening, Mains Hindi + GS merit, and qualifying PET/PST.', true, 'https://bpssc.bihar.gov.in', '["Prelims (OMR)","Mains Paper 1 & 2","PET / PST"]'::jsonb, '{"questions":100,"marks":200,"duration_minutes":120,"positive_marks":2,"negative_marks":0.2,"negative_label":"-0.20","summary":"Pre: 100 Qs / 200M / 120m (-0.2) | Mains: 100 HI + 100 GS (400M)"}'::jsonb, '[{"stage":"Prelims","subject":"General Knowledge & Current Affairs","topics":["Current Affairs","Static GK","Indian History & Polity","Geography & Economy","Bihar Special GK"]},{"stage":"Mains","subject":"General Hindi & GS Paper 2","topics":["General Hindi (Qualifying 30%)","General Science","Civics & Indian History","Geography & Polity","Mathematics & Reasoning"]}]'::jsonb
from public.exam_categories c
where c.slug = 'police'
  and not exists (select 1 from public.exams e where e.slug = 'bihar-police-si');
update public.exams
set
  syllabus_json = case when syllabus_json is null or syllabus_json = '[]'::jsonb then '[{"stage":"Prelims","subject":"General Knowledge & Current Affairs","topics":["Current Affairs","Static GK","Indian History & Polity","Geography & Economy","Bihar Special GK"]},{"stage":"Mains","subject":"General Hindi & GS Paper 2","topics":["General Hindi (Qualifying 30%)","General Science","Civics & Indian History","Geography & Polity","Mathematics & Reasoning"]}]'::jsonb else syllabus_json end,
  stages_json = case when stages_json is null or stages_json = '[]'::jsonb then '["Prelims (OMR)","Mains Paper 1 & 2","PET / PST"]'::jsonb else stages_json end,
  official_source_url = coalesce(nullif(official_source_url, ''), 'https://bpssc.bihar.gov.in'),
  description = coalesce(nullif(description, ''), 'BPSSC Daroga three-stage officer exam: Prelims GK screening, Mains Hindi + GS merit, and qualifying PET/PST.')
where slug = 'bihar-police-si';

insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General Knowledge & Current Affairs', 'general-knowledge-ca', 100, 200, 1
from public.exams e
where e.slug = 'bihar-police-si'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'general-knowledge-ca' or lower(s.name) = lower('General Knowledge & Current Affairs'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General Hindi (Mains Paper 1)', 'general-hindi', 100, 200, 2
from public.exams e
where e.slug = 'bihar-police-si'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'general-hindi' or lower(s.name) = lower('General Hindi (Mains Paper 1)'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General Studies, Science & Maths (Mains P2)', 'general-studies-maths', 100, 200, 3
from public.exams e
where e.slug = 'bihar-police-si'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'general-studies-maths' or lower(s.name) = lower('General Studies, Science & Maths (Mains P2)'))
  );

-- Category: Railways (railways)
insert into public.exam_categories (name, slug, display_order)
select 'Railways', 'railways', 3
where not exists (select 1 from public.exam_categories where slug = 'railways');

insert into public.exams (category_id, name, slug, description, is_active, official_source_url, stages_json, pattern_json, syllabus_json)
select c.id, 'RRB NTPC', 'rrb-ntpc', 'Graduate & Undergraduate Non-Technical Popular Categories CBT 1 and CBT 2 with no English language section.', true, 'https://indianrailways.gov.in', '["CBT 1 (Screening)","CBT 2 (Merit)","DV & Medical"]'::jsonb, '{"questions":100,"marks":100,"duration_minutes":90,"positive_marks":1,"negative_marks":0.33,"negative_label":"-1/3","summary":"CBT 1: 100 Qs / 100M (40 GA, 30 Math, 30 Reas) | CBT 2: 120 Qs / 120M · -1/3"}'::jsonb, '[{"stage":"CBT 1 & 2","subject":"Mathematics","topics":["Number System & BODMAS","Decimals, Fractions & LCM/HCF","Ratio, Percentage & SI/CI","Profit, Loss & Discount","Time & Work / Pipes","Time & Distance / Trains / Boats","Mensuration 2D/3D","Algebra, Geometry & Trigonometry","Elementary Statistics & DI"]},{"stage":"CBT 1 & 2","subject":"General Intelligence & Reasoning","topics":["Analogies & Series","Coding-Decoding","Math Operations","Blood Relations","Syllogism & Venn Diagrams","Puzzles & Seating","Data Sufficiency","Statement-Conclusion & Decision Making"]},{"stage":"CBT 1 & 2","subject":"General Awareness","topics":["Current Affairs","Sports, Art & Culture","General Science (Class 10)","History & Freedom Struggle","India & World Geography","Polity & Economy","Space/Nuclear & Computers","UN, Transport & Environment"]}]'::jsonb
from public.exam_categories c
where c.slug = 'railways'
  and not exists (select 1 from public.exams e where e.slug = 'rrb-ntpc');
update public.exams
set
  syllabus_json = case when syllabus_json is null or syllabus_json = '[]'::jsonb then '[{"stage":"CBT 1 & 2","subject":"Mathematics","topics":["Number System & BODMAS","Decimals, Fractions & LCM/HCF","Ratio, Percentage & SI/CI","Profit, Loss & Discount","Time & Work / Pipes","Time & Distance / Trains / Boats","Mensuration 2D/3D","Algebra, Geometry & Trigonometry","Elementary Statistics & DI"]},{"stage":"CBT 1 & 2","subject":"General Intelligence & Reasoning","topics":["Analogies & Series","Coding-Decoding","Math Operations","Blood Relations","Syllogism & Venn Diagrams","Puzzles & Seating","Data Sufficiency","Statement-Conclusion & Decision Making"]},{"stage":"CBT 1 & 2","subject":"General Awareness","topics":["Current Affairs","Sports, Art & Culture","General Science (Class 10)","History & Freedom Struggle","India & World Geography","Polity & Economy","Space/Nuclear & Computers","UN, Transport & Environment"]}]'::jsonb else syllabus_json end,
  stages_json = case when stages_json is null or stages_json = '[]'::jsonb then '["CBT 1 (Screening)","CBT 2 (Merit)","DV & Medical"]'::jsonb else stages_json end,
  official_source_url = coalesce(nullif(official_source_url, ''), 'https://indianrailways.gov.in'),
  description = coalesce(nullif(description, ''), 'Graduate & Undergraduate Non-Technical Popular Categories CBT 1 and CBT 2 with no English language section.')
where slug = 'rrb-ntpc';

insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Mathematics', 'mathematics', 30, 30, 1
from public.exams e
where e.slug = 'rrb-ntpc'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'mathematics' or lower(s.name) = lower('Mathematics'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General Intelligence & Reasoning', 'general-intelligence-reasoning', 30, 30, 2
from public.exams e
where e.slug = 'rrb-ntpc'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'general-intelligence-reasoning' or lower(s.name) = lower('General Intelligence & Reasoning'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General Awareness', 'general-awareness', 40, 40, 3
from public.exams e
where e.slug = 'rrb-ntpc'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'general-awareness' or lower(s.name) = lower('General Awareness'))
  );

insert into public.exams (category_id, name, slug, description, is_active, official_source_url, stages_json, pattern_json, syllabus_json)
select c.id, 'RRB Group D', 'rrb-group-d', 'RRC Level-1 recruitment featuring single CBT followed by qualifying PET, DV, and Medical.', true, 'https://indianrailways.gov.in', '["CBT (100 Qs)","PET (Qualifying)","DV & Medical"]'::jsonb, '{"questions":100,"marks":100,"duration_minutes":90,"positive_marks":1,"negative_marks":0.33,"negative_label":"-1/3","summary":"100 Qs (25 Sci, 25 Math, 30 Reas, 20 GA) · 100M · 90m · -1/3"}'::jsonb, '[{"stage":"CBT","subject":"General Science","topics":["Physics (Motion, Force, Energy, Light, Electricity)","Chemistry (Reactions, Acids/Bases, Periodic Table, Metals)","Life Sciences (Human Body, Kingdoms, Diseases)"]},{"stage":"CBT","subject":"Mathematics","topics":["Number System & BODMAS","LCM/HCF & Fractions","Ratio, %, SI/CI & Profit/Loss","Time & Work / Distance","Algebra, Geometry, Trigonometry & Statistics"]},{"stage":"CBT","subject":"Reasoning & GA","topics":["Analogies, Series & Coding","Syllogism & Venn Diagram","Data Sufficiency & Directions","6–8 Month Current Affairs","Science & Tech, Sports, Culture, History & Polity"]}]'::jsonb
from public.exam_categories c
where c.slug = 'railways'
  and not exists (select 1 from public.exams e where e.slug = 'rrb-group-d');
update public.exams
set
  syllabus_json = case when syllabus_json is null or syllabus_json = '[]'::jsonb then '[{"stage":"CBT","subject":"General Science","topics":["Physics (Motion, Force, Energy, Light, Electricity)","Chemistry (Reactions, Acids/Bases, Periodic Table, Metals)","Life Sciences (Human Body, Kingdoms, Diseases)"]},{"stage":"CBT","subject":"Mathematics","topics":["Number System & BODMAS","LCM/HCF & Fractions","Ratio, %, SI/CI & Profit/Loss","Time & Work / Distance","Algebra, Geometry, Trigonometry & Statistics"]},{"stage":"CBT","subject":"Reasoning & GA","topics":["Analogies, Series & Coding","Syllogism & Venn Diagram","Data Sufficiency & Directions","6–8 Month Current Affairs","Science & Tech, Sports, Culture, History & Polity"]}]'::jsonb else syllabus_json end,
  stages_json = case when stages_json is null or stages_json = '[]'::jsonb then '["CBT (100 Qs)","PET (Qualifying)","DV & Medical"]'::jsonb else stages_json end,
  official_source_url = coalesce(nullif(official_source_url, ''), 'https://indianrailways.gov.in'),
  description = coalesce(nullif(description, ''), 'RRC Level-1 recruitment featuring single CBT followed by qualifying PET, DV, and Medical.')
where slug = 'rrb-group-d';

insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General Science', 'general-science', 25, 25, 1
from public.exams e
where e.slug = 'rrb-group-d'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'general-science' or lower(s.name) = lower('General Science'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Mathematics', 'mathematics', 25, 25, 2
from public.exams e
where e.slug = 'rrb-group-d'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'mathematics' or lower(s.name) = lower('Mathematics'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Reasoning', 'reasoning', 30, 30, 3
from public.exams e
where e.slug = 'rrb-group-d'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'reasoning' or lower(s.name) = lower('Reasoning'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General Awareness & CA', 'general-awareness-ca', 20, 20, 4
from public.exams e
where e.slug = 'rrb-group-d'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'general-awareness-ca' or lower(s.name) = lower('General Awareness & CA'))
  );

insert into public.exams (category_id, name, slug, description, is_active, official_source_url, stages_json, pattern_json, syllabus_json)
select c.id, 'RRB ALP', 'rrb-alp', 'Assistant Loco Pilot revised CEN 01/2026 pattern: CBT 1 (no GA), CBT 2 (Part A + Trade Part B), and CBAT.', true, 'https://indianrailways.gov.in', '["CBT 1 (Qualifying)","CBT 2 Part A & B","CBAT (50% Merit)"]'::jsonb, '{"questions":75,"marks":75,"duration_minutes":60,"positive_marks":1,"negative_marks":0.33,"negative_label":"-1/3","summary":"CBT 1: 75 Qs / 60m | CBT 2: 175 Qs / 150m (50% Merit + 50% CBAT) · -1/3"}'::jsonb, '[{"stage":"CBT 1 & 2","subject":"Mathematics & Reasoning","topics":["Number System, BODMAS, LCM/HCF","Ratio, %, SI/CI & Profit/Loss","Algebra, Geometry & Trigonometry","Calendar, Clock & Pipes","Series, Coding, Syllogism, Venn & DI"]},{"stage":"CBT 1","subject":"General Science","topics":["10th CBSE Physics","10th CBSE Chemistry","10th CBSE Life Sciences"]},{"stage":"CBT 2 Part A","subject":"Basic Science & Engineering","topics":["Engineering Drawing & Projections","Units, Mass, Weight & Density","Work, Power & Energy","Heat, Temperature & Basic Electricity","Levers & Simple Machines","Safety, Health, Environment & IT Literacy"]}]'::jsonb
from public.exam_categories c
where c.slug = 'railways'
  and not exists (select 1 from public.exams e where e.slug = 'rrb-alp');
update public.exams
set
  syllabus_json = case when syllabus_json is null or syllabus_json = '[]'::jsonb then '[{"stage":"CBT 1 & 2","subject":"Mathematics & Reasoning","topics":["Number System, BODMAS, LCM/HCF","Ratio, %, SI/CI & Profit/Loss","Algebra, Geometry & Trigonometry","Calendar, Clock & Pipes","Series, Coding, Syllogism, Venn & DI"]},{"stage":"CBT 1","subject":"General Science","topics":["10th CBSE Physics","10th CBSE Chemistry","10th CBSE Life Sciences"]},{"stage":"CBT 2 Part A","subject":"Basic Science & Engineering","topics":["Engineering Drawing & Projections","Units, Mass, Weight & Density","Work, Power & Energy","Heat, Temperature & Basic Electricity","Levers & Simple Machines","Safety, Health, Environment & IT Literacy"]}]'::jsonb else syllabus_json end,
  stages_json = case when stages_json is null or stages_json = '[]'::jsonb then '["CBT 1 (Qualifying)","CBT 2 Part A & B","CBAT (50% Merit)"]'::jsonb else stages_json end,
  official_source_url = coalesce(nullif(official_source_url, ''), 'https://indianrailways.gov.in'),
  description = coalesce(nullif(description, ''), 'Assistant Loco Pilot revised CEN 01/2026 pattern: CBT 1 (no GA), CBT 2 (Part A + Trade Part B), and CBAT.')
where slug = 'rrb-alp';

insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Mathematics', 'mathematics', 20, 20, 1
from public.exams e
where e.slug = 'rrb-alp'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'mathematics' or lower(s.name) = lower('Mathematics'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Mental Ability & Reasoning', 'mental-ability-reasoning', 25, 25, 2
from public.exams e
where e.slug = 'rrb-alp'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'mental-ability-reasoning' or lower(s.name) = lower('Mental Ability & Reasoning'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General Science', 'general-science', 20, 20, 3
from public.exams e
where e.slug = 'rrb-alp'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'general-science' or lower(s.name) = lower('General Science'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Basic Science & Engineering (CBT 2)', 'basic-science-engineering', 40, 40, 4
from public.exams e
where e.slug = 'rrb-alp'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'basic-science-engineering' or lower(s.name) = lower('Basic Science & Engineering (CBT 2)'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Relevant Trade (CBT 2 Part B)', 'relevant-trade', 75, 75, 5
from public.exams e
where e.slug = 'rrb-alp'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'relevant-trade' or lower(s.name) = lower('Relevant Trade (CBT 2 Part B)'))
  );

insert into public.exams (category_id, name, slug, description, is_active, official_source_url, stages_json, pattern_json, syllabus_json)
select c.id, 'RRB Technician (Grade I & III)', 'rrb-technician', 'Single-stage CBT for Technician Grade I Signal (Basic Science & Computers focus) and Grade III (General Science 40M).', true, 'https://indianrailways.gov.in', '["Single CBT (100 Qs)","DV & Medical"]'::jsonb, '{"questions":100,"marks":100,"duration_minutes":90,"positive_marks":1,"negative_marks":0.33,"negative_label":"-1/3","summary":"Gr I: 35 BSE, 20 Comp, 20 Math, 15 Reas, 10 GA | Gr III: 40 Sci, 25 Math, 25 Reas, 10 GA"}'::jsonb, '[{"stage":"Gr I CBT","subject":"Basic Science & Engineering","topics":["Physics Fundamentals","Electricity & Magnetism","Faraday & Ampere Laws","Basic & Digital Electronics","Microprocessors & Measurements","CRO, LCD/LED & Transducers"]},{"stage":"Gr I CBT","subject":"Basics of Computers","topics":["Computer Architecture & I/O","Storage & Networking","OS (Windows/Unix/Linux)","MS Office, Internet & Email","Viruses & Data Representation"]},{"stage":"Gr III CBT","subject":"General Science & Common","topics":["10th Physics, Chemistry & Life Sciences","Quadratic, AP, Triangles, Trig & Stats","Analytical Reasoning & Syllogism","Current Affairs, Polity & History"]}]'::jsonb
from public.exam_categories c
where c.slug = 'railways'
  and not exists (select 1 from public.exams e where e.slug = 'rrb-technician');
update public.exams
set
  syllabus_json = case when syllabus_json is null or syllabus_json = '[]'::jsonb then '[{"stage":"Gr I CBT","subject":"Basic Science & Engineering","topics":["Physics Fundamentals","Electricity & Magnetism","Faraday & Ampere Laws","Basic & Digital Electronics","Microprocessors & Measurements","CRO, LCD/LED & Transducers"]},{"stage":"Gr I CBT","subject":"Basics of Computers","topics":["Computer Architecture & I/O","Storage & Networking","OS (Windows/Unix/Linux)","MS Office, Internet & Email","Viruses & Data Representation"]},{"stage":"Gr III CBT","subject":"General Science & Common","topics":["10th Physics, Chemistry & Life Sciences","Quadratic, AP, Triangles, Trig & Stats","Analytical Reasoning & Syllogism","Current Affairs, Polity & History"]}]'::jsonb else syllabus_json end,
  stages_json = case when stages_json is null or stages_json = '[]'::jsonb then '["Single CBT (100 Qs)","DV & Medical"]'::jsonb else stages_json end,
  official_source_url = coalesce(nullif(official_source_url, ''), 'https://indianrailways.gov.in'),
  description = coalesce(nullif(description, ''), 'Single-stage CBT for Technician Grade I Signal (Basic Science & Computers focus) and Grade III (General Science 40M).')
where slug = 'rrb-technician';

insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Basic Science & Engineering (Gr I)', 'basic-science-engineering', 35, 35, 1
from public.exams e
where e.slug = 'rrb-technician'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'basic-science-engineering' or lower(s.name) = lower('Basic Science & Engineering (Gr I)'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General Science (Gr III)', 'general-science', 40, 40, 2
from public.exams e
where e.slug = 'rrb-technician'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'general-science' or lower(s.name) = lower('General Science (Gr III)'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Basics of Computers & Apps (Gr I)', 'computer-applications', 20, 20, 3
from public.exams e
where e.slug = 'rrb-technician'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'computer-applications' or lower(s.name) = lower('Basics of Computers & Apps (Gr I)'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Mathematics', 'mathematics', 25, 25, 4
from public.exams e
where e.slug = 'rrb-technician'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'mathematics' or lower(s.name) = lower('Mathematics'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General Intelligence & Reasoning', 'general-intelligence-reasoning', 25, 25, 5
from public.exams e
where e.slug = 'rrb-technician'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'general-intelligence-reasoning' or lower(s.name) = lower('General Intelligence & Reasoning'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General Awareness', 'general-awareness', 10, 10, 6
from public.exams e
where e.slug = 'rrb-technician'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'general-awareness' or lower(s.name) = lower('General Awareness'))
  );

insert into public.exams (category_id, name, slug, description, is_active, official_source_url, stages_json, pattern_json, syllabus_json)
select c.id, 'RRB JE / DMS / CMA', 'rrb-je', 'Two-stage CBT recruitment for Junior Engineer, DMS, and CMA across Civil, Electrical, Electronics, and Mechanical branches.', true, 'https://indianrailways.gov.in', '["CBT 1 (Screening)","CBT 2 (Merit)","DV & Medical"]'::jsonb, '{"questions":100,"marks":100,"duration_minutes":90,"positive_marks":1,"negative_marks":0.33,"negative_label":"-1/3","summary":"CBT 1: 100 Qs / 90m | CBT 2: 150 Qs / 120m (100 Tech + 50 Non-Tech) · -1/3"}'::jsonb, '[{"stage":"CBT 2","subject":"Environment & Computers","topics":["Pollution Types & Control","Waste Management","Global Warming, Acid Rain & Ozone","Computer Architecture, OS & MS Office","Networking, Internet & Viruses"]},{"stage":"CBT 2","subject":"Technical Abilities","topics":["Civil: Structures, Soil, Concrete, Surveying, Highway & Hydraulics","Electrical: Circuits, Machines, Power Systems & Measurements","Electronics: Digital, Linear IC, Microprocessors & Networks","Mechanical: SOM, Thermal, Fluids, Machining & Welding"]}]'::jsonb
from public.exam_categories c
where c.slug = 'railways'
  and not exists (select 1 from public.exams e where e.slug = 'rrb-je');
update public.exams
set
  syllabus_json = case when syllabus_json is null or syllabus_json = '[]'::jsonb then '[{"stage":"CBT 2","subject":"Environment & Computers","topics":["Pollution Types & Control","Waste Management","Global Warming, Acid Rain & Ozone","Computer Architecture, OS & MS Office","Networking, Internet & Viruses"]},{"stage":"CBT 2","subject":"Technical Abilities","topics":["Civil: Structures, Soil, Concrete, Surveying, Highway & Hydraulics","Electrical: Circuits, Machines, Power Systems & Measurements","Electronics: Digital, Linear IC, Microprocessors & Networks","Mechanical: SOM, Thermal, Fluids, Machining & Welding"]}]'::jsonb else syllabus_json end,
  stages_json = case when stages_json is null or stages_json = '[]'::jsonb then '["CBT 1 (Screening)","CBT 2 (Merit)","DV & Medical"]'::jsonb else stages_json end,
  official_source_url = coalesce(nullif(official_source_url, ''), 'https://indianrailways.gov.in'),
  description = coalesce(nullif(description, ''), 'Two-stage CBT recruitment for Junior Engineer, DMS, and CMA across Civil, Electrical, Electronics, and Mechanical branches.')
where slug = 'rrb-je';

insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Mathematics', 'mathematics', 30, 30, 1
from public.exams e
where e.slug = 'rrb-je'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'mathematics' or lower(s.name) = lower('Mathematics'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General Science', 'general-science', 30, 30, 2
from public.exams e
where e.slug = 'rrb-je'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'general-science' or lower(s.name) = lower('General Science'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General Intelligence & Reasoning', 'general-intelligence-reasoning', 25, 25, 3
from public.exams e
where e.slug = 'rrb-je'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'general-intelligence-reasoning' or lower(s.name) = lower('General Intelligence & Reasoning'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General Awareness', 'general-awareness', 15, 15, 4
from public.exams e
where e.slug = 'rrb-je'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'general-awareness' or lower(s.name) = lower('General Awareness'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Environment & Pollution Control (CBT 2)', 'environment-pollution-control', 10, 10, 5
from public.exams e
where e.slug = 'rrb-je'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'environment-pollution-control' or lower(s.name) = lower('Environment & Pollution Control (CBT 2)'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Basics of Computers (CBT 2)', 'computer-applications', 10, 10, 6
from public.exams e
where e.slug = 'rrb-je'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'computer-applications' or lower(s.name) = lower('Basics of Computers (CBT 2)'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Technical Abilities (CBT 2)', 'technical-abilities', 100, 100, 7
from public.exams e
where e.slug = 'rrb-je'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'technical-abilities' or lower(s.name) = lower('Technical Abilities (CBT 2)'))
  );

insert into public.exams (category_id, name, slug, description, is_active, official_source_url, stages_json, pattern_json, syllabus_json)
select c.id, 'RPF Constable', 'rpf-constable', 'Railway Protection Force Constable 10th-level CBT (no English) followed by rigorous qualifying PET & PMT.', true, 'https://indianrailways.gov.in', '["CBT (120 Qs)","PET & PMT","DV"]'::jsonb, '{"questions":120,"marks":120,"duration_minutes":90,"positive_marks":1,"negative_marks":0.33,"negative_label":"-1/3","summary":"120 Qs (50 GA, 35 Math, 35 Reas) · 120M · 90m · -1/3"}'::jsonb, '[{"stage":"CBT","subject":"General Awareness","topics":["Current Affairs","Indian History & Culture","Geography & Economy","Polity & Constitution","General Science & Sports"]},{"stage":"CBT","subject":"Basic Arithmetic & Reasoning","topics":["Number System, Fractions, Ratio & %","SI/CI, Profit/Loss & Discount","DI Tables, Mensuration, Time & Work/Distance","Analogy, Series, Spatial, Syllogism & Coding"]}]'::jsonb
from public.exam_categories c
where c.slug = 'railways'
  and not exists (select 1 from public.exams e where e.slug = 'rpf-constable');
update public.exams
set
  syllabus_json = case when syllabus_json is null or syllabus_json = '[]'::jsonb then '[{"stage":"CBT","subject":"General Awareness","topics":["Current Affairs","Indian History & Culture","Geography & Economy","Polity & Constitution","General Science & Sports"]},{"stage":"CBT","subject":"Basic Arithmetic & Reasoning","topics":["Number System, Fractions, Ratio & %","SI/CI, Profit/Loss & Discount","DI Tables, Mensuration, Time & Work/Distance","Analogy, Series, Spatial, Syllogism & Coding"]}]'::jsonb else syllabus_json end,
  stages_json = case when stages_json is null or stages_json = '[]'::jsonb then '["CBT (120 Qs)","PET & PMT","DV"]'::jsonb else stages_json end,
  official_source_url = coalesce(nullif(official_source_url, ''), 'https://indianrailways.gov.in'),
  description = coalesce(nullif(description, ''), 'Railway Protection Force Constable 10th-level CBT (no English) followed by rigorous qualifying PET & PMT.')
where slug = 'rpf-constable';

insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General Awareness', 'general-awareness', 50, 50, 1
from public.exams e
where e.slug = 'rpf-constable'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'general-awareness' or lower(s.name) = lower('General Awareness'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Basic Arithmetic', 'basic-arithmetic', 35, 35, 2
from public.exams e
where e.slug = 'rpf-constable'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'basic-arithmetic' or lower(s.name) = lower('Basic Arithmetic'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General Intelligence & Reasoning', 'general-intelligence-reasoning', 35, 35, 3
from public.exams e
where e.slug = 'rpf-constable'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'general-intelligence-reasoning' or lower(s.name) = lower('General Intelligence & Reasoning'))
  );

insert into public.exams (category_id, name, slug, description, is_active, official_source_url, stages_json, pattern_json, syllabus_json)
select c.id, 'RPF Sub-Inspector (SI)', 'rpf-si', 'Railway Protection Force SI Graduate-level CBT (no English) deciding 100% merit alongside qualifying PET & PMT.', true, 'https://indianrailways.gov.in', '["CBT (120 Qs)","PET & PMT","DV"]'::jsonb, '{"questions":120,"marks":120,"duration_minutes":90,"positive_marks":1,"negative_marks":0.33,"negative_label":"-1/3","summary":"120 Qs (50 GA, 35 Math, 35 Reas) · 120M · 90m · -1/3"}'::jsonb, '[{"stage":"CBT","subject":"General Awareness","topics":["Current Affairs","Ancient/Medieval/Modern History","India & World Geography","Constitution, Polity & Economy","General Science & Environment"]},{"stage":"CBT","subject":"Basic Arithmetic & Reasoning","topics":["Arithmetic & Mensuration","Tables & Graphs (DI)","Syllogism & Statement-Conclusion","Coding-Decoding & Non-Verbal Series"]}]'::jsonb
from public.exam_categories c
where c.slug = 'railways'
  and not exists (select 1 from public.exams e where e.slug = 'rpf-si');
update public.exams
set
  syllabus_json = case when syllabus_json is null or syllabus_json = '[]'::jsonb then '[{"stage":"CBT","subject":"General Awareness","topics":["Current Affairs","Ancient/Medieval/Modern History","India & World Geography","Constitution, Polity & Economy","General Science & Environment"]},{"stage":"CBT","subject":"Basic Arithmetic & Reasoning","topics":["Arithmetic & Mensuration","Tables & Graphs (DI)","Syllogism & Statement-Conclusion","Coding-Decoding & Non-Verbal Series"]}]'::jsonb else syllabus_json end,
  stages_json = case when stages_json is null or stages_json = '[]'::jsonb then '["CBT (120 Qs)","PET & PMT","DV"]'::jsonb else stages_json end,
  official_source_url = coalesce(nullif(official_source_url, ''), 'https://indianrailways.gov.in'),
  description = coalesce(nullif(description, ''), 'Railway Protection Force SI Graduate-level CBT (no English) deciding 100% merit alongside qualifying PET & PMT.')
where slug = 'rpf-si';

insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General Awareness', 'general-awareness', 50, 50, 1
from public.exams e
where e.slug = 'rpf-si'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'general-awareness' or lower(s.name) = lower('General Awareness'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Basic Arithmetic', 'basic-arithmetic', 35, 35, 2
from public.exams e
where e.slug = 'rpf-si'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'basic-arithmetic' or lower(s.name) = lower('Basic Arithmetic'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General Intelligence & Reasoning', 'general-intelligence-reasoning', 35, 35, 3
from public.exams e
where e.slug = 'rpf-si'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'general-intelligence-reasoning' or lower(s.name) = lower('General Intelligence & Reasoning'))
  );

insert into public.exams (category_id, name, slug, description, is_active, official_source_url, stages_json, pattern_json, syllabus_json)
select c.id, 'RRB Paramedical Categories', 'rrb-paramedical', 'Single-stage CBT for Nursing Superintendent, Pharmacist, ECG Technician, and Lab posts with 70% Professional Ability.', true, 'https://indianrailways.gov.in', '["Single CBT (100 Qs)","DV & Medical"]'::jsonb, '{"questions":100,"marks":100,"duration_minutes":90,"positive_marks":1,"negative_marks":0.33,"negative_label":"-1/3","summary":"100 Qs (70 Prof, 10 GA, 10 Math/Reas, 10 Sci) · 100M · 90m · -1/3"}'::jsonb, '[{"stage":"CBT","subject":"Professional Ability","topics":["Nursing: Anatomy, Physiology, Med-Surg, Pediatric, OBG & Community Health","Pharmacy: Pharmaceutics, Pharmacology & Clinical Pharmacy","ECG: Biochemistry & Cardiovascular Investigations"]},{"stage":"CBT","subject":"Non-Technical (30M)","topics":["RRB Arithmetic & Reasoning","10th Physics, Chemistry & Life Sciences","Current Affairs, Polity & Geography"]}]'::jsonb
from public.exam_categories c
where c.slug = 'railways'
  and not exists (select 1 from public.exams e where e.slug = 'rrb-paramedical');
update public.exams
set
  syllabus_json = case when syllabus_json is null or syllabus_json = '[]'::jsonb then '[{"stage":"CBT","subject":"Professional Ability","topics":["Nursing: Anatomy, Physiology, Med-Surg, Pediatric, OBG & Community Health","Pharmacy: Pharmaceutics, Pharmacology & Clinical Pharmacy","ECG: Biochemistry & Cardiovascular Investigations"]},{"stage":"CBT","subject":"Non-Technical (30M)","topics":["RRB Arithmetic & Reasoning","10th Physics, Chemistry & Life Sciences","Current Affairs, Polity & Geography"]}]'::jsonb else syllabus_json end,
  stages_json = case when stages_json is null or stages_json = '[]'::jsonb then '["Single CBT (100 Qs)","DV & Medical"]'::jsonb else stages_json end,
  official_source_url = coalesce(nullif(official_source_url, ''), 'https://indianrailways.gov.in'),
  description = coalesce(nullif(description, ''), 'Single-stage CBT for Nursing Superintendent, Pharmacist, ECG Technician, and Lab posts with 70% Professional Ability.')
where slug = 'rrb-paramedical';

insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Professional Ability', 'professional-ability', 70, 70, 1
from public.exams e
where e.slug = 'rrb-paramedical'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'professional-ability' or lower(s.name) = lower('Professional Ability'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General Awareness', 'general-awareness', 10, 10, 2
from public.exams e
where e.slug = 'rrb-paramedical'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'general-awareness' or lower(s.name) = lower('General Awareness'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General Arithmetic, GI & Reasoning', 'arithmetic-gi-reasoning', 10, 10, 3
from public.exams e
where e.slug = 'rrb-paramedical'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'arithmetic-gi-reasoning' or lower(s.name) = lower('General Arithmetic, GI & Reasoning'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General Science', 'general-science', 10, 10, 4
from public.exams e
where e.slug = 'rrb-paramedical'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'general-science' or lower(s.name) = lower('General Science'))
  );

insert into public.exams (category_id, name, slug, description, is_active, official_source_url, stages_json, pattern_json, syllabus_json)
select c.id, 'RRB Ministerial & Isolated Categories', 'rrb-ministerial-isolated', 'Specialized railway CBT covering Teachers, Jr. Translator (Hindi), Stenographer, Welfare Inspector, and Law posts.', true, 'https://indianrailways.gov.in', '["Single CBT (100 Qs)","Skill / Teaching / Translation Test","DV"]'::jsonb, '{"questions":100,"marks":100,"duration_minutes":90,"positive_marks":1,"negative_marks":0.33,"negative_label":"-1/3","summary":"100 Qs (50 Prof, 15 GA, 15 Reas, 10 Math, 10 Sci) · 90m · -1/3"}'::jsonb, '[{"stage":"CBT","subject":"Common & Translator Topics","topics":["RRB Arithmetic & Reasoning","10th General Science","Computer Fundamentals & MS Office","English/Hindi Grammar & Translation"]}]'::jsonb
from public.exam_categories c
where c.slug = 'railways'
  and not exists (select 1 from public.exams e where e.slug = 'rrb-ministerial-isolated');
update public.exams
set
  syllabus_json = case when syllabus_json is null or syllabus_json = '[]'::jsonb then '[{"stage":"CBT","subject":"Common & Translator Topics","topics":["RRB Arithmetic & Reasoning","10th General Science","Computer Fundamentals & MS Office","English/Hindi Grammar & Translation"]}]'::jsonb else syllabus_json end,
  stages_json = case when stages_json is null or stages_json = '[]'::jsonb then '["Single CBT (100 Qs)","Skill / Teaching / Translation Test","DV"]'::jsonb else stages_json end,
  official_source_url = coalesce(nullif(official_source_url, ''), 'https://indianrailways.gov.in'),
  description = coalesce(nullif(description, ''), 'Specialized railway CBT covering Teachers, Jr. Translator (Hindi), Stenographer, Welfare Inspector, and Law posts.')
where slug = 'rrb-ministerial-isolated';

insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Professional Ability', 'professional-ability', 50, 50, 1
from public.exams e
where e.slug = 'rrb-ministerial-isolated'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'professional-ability' or lower(s.name) = lower('Professional Ability'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General Awareness', 'general-awareness', 15, 15, 2
from public.exams e
where e.slug = 'rrb-ministerial-isolated'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'general-awareness' or lower(s.name) = lower('General Awareness'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General Intelligence & Reasoning', 'general-intelligence-reasoning', 15, 15, 3
from public.exams e
where e.slug = 'rrb-ministerial-isolated'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'general-intelligence-reasoning' or lower(s.name) = lower('General Intelligence & Reasoning'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Mathematics', 'mathematics', 10, 10, 4
from public.exams e
where e.slug = 'rrb-ministerial-isolated'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'mathematics' or lower(s.name) = lower('Mathematics'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General Science', 'general-science', 10, 10, 5
from public.exams e
where e.slug = 'rrb-ministerial-isolated'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'general-science' or lower(s.name) = lower('General Science'))
  );

-- Category: Banking (banking)
insert into public.exam_categories (name, slug, display_order)
select 'Banking', 'banking', 4
where not exists (select 1 from public.exam_categories where slug = 'banking');

insert into public.exams (category_id, name, slug, description, is_active, official_source_url, stages_json, pattern_json, syllabus_json)
select c.id, 'IBPS PO Prelims', 'ibps-po-prelims', 'Revised 2026 IBPS PO (CRP PO/MT-XVI) Prelims & Mains covering locked sectional timers, DI, Reasoning, and Descriptive.', true, 'https://www.ibps.in', '["Prelims","Mains (Obj + Descriptive)","Personality Test & Interview"]'::jsonb, '{"questions":100,"marks":100,"duration_minutes":60,"positive_marks":1,"negative_marks":0.25,"negative_label":"-0.25","summary":"Pre: 100 Qs (30 Eng, 35 Quant/30M, 35 Reas/40M) · 60m | Mains: 170+2 Qs / 225M"}'::jsonb, '[{"stage":"Prelims & Mains","subject":"Reasoning Ability","topics":["Puzzles & Seating (Floor/Flat/Box/Scheduling)","Syllogism & Coded Inequalities","Blood Relations & Directions","Coding-Decoding & Input-Output","Data Sufficiency & Critical Reasoning"]},{"stage":"Prelims & Mains","subject":"Quantitative Aptitude & DI","topics":["Simplification & Approximation","Number Series & Quadratic Equations","Table, Bar, Line, Pie, Caselet & Missing DI","Arithmetic, Mensuration, P&C & Probability","Quantity Comparison & Data Sufficiency"]},{"stage":"Prelims & Mains","subject":"English & Banking Awareness","topics":["Reading Comprehension & Cloze","Para Jumbles, Error Spotting & Word Swap","Connectors & Descriptive Essay/Comprehension","6-Month CA, RBI Circulars, Digital Banking, Budget & Schemes"]}]'::jsonb
from public.exam_categories c
where c.slug = 'banking'
  and not exists (select 1 from public.exams e where e.slug = 'ibps-po-prelims');
update public.exams
set
  syllabus_json = case when syllabus_json is null or syllabus_json = '[]'::jsonb then '[{"stage":"Prelims & Mains","subject":"Reasoning Ability","topics":["Puzzles & Seating (Floor/Flat/Box/Scheduling)","Syllogism & Coded Inequalities","Blood Relations & Directions","Coding-Decoding & Input-Output","Data Sufficiency & Critical Reasoning"]},{"stage":"Prelims & Mains","subject":"Quantitative Aptitude & DI","topics":["Simplification & Approximation","Number Series & Quadratic Equations","Table, Bar, Line, Pie, Caselet & Missing DI","Arithmetic, Mensuration, P&C & Probability","Quantity Comparison & Data Sufficiency"]},{"stage":"Prelims & Mains","subject":"English & Banking Awareness","topics":["Reading Comprehension & Cloze","Para Jumbles, Error Spotting & Word Swap","Connectors & Descriptive Essay/Comprehension","6-Month CA, RBI Circulars, Digital Banking, Budget & Schemes"]}]'::jsonb else syllabus_json end,
  stages_json = case when stages_json is null or stages_json = '[]'::jsonb then '["Prelims","Mains (Obj + Descriptive)","Personality Test & Interview"]'::jsonb else stages_json end,
  official_source_url = coalesce(nullif(official_source_url, ''), 'https://www.ibps.in'),
  description = coalesce(nullif(description, ''), 'Revised 2026 IBPS PO (CRP PO/MT-XVI) Prelims & Mains covering locked sectional timers, DI, Reasoning, and Descriptive.')
where slug = 'ibps-po-prelims';

insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'English Language', 'english-language', 30, 30, 1
from public.exams e
where e.slug = 'ibps-po-prelims'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'english-language' or lower(s.name) = lower('English Language'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Quantitative Aptitude', 'quantitative-aptitude', 35, 30, 2
from public.exams e
where e.slug = 'ibps-po-prelims'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'quantitative-aptitude' or lower(s.name) = lower('Quantitative Aptitude'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Reasoning Ability', 'reasoning-ability', 35, 40, 3
from public.exams e
where e.slug = 'ibps-po-prelims'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'reasoning-ability' or lower(s.name) = lower('Reasoning Ability'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General / Banking Awareness (Mains)', 'general-banking-awareness', 50, 60, 4
from public.exams e
where e.slug = 'ibps-po-prelims'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'general-banking-awareness' or lower(s.name) = lower('General / Banking Awareness (Mains)'))
  );

insert into public.exams (category_id, name, slug, description, is_active, official_source_url, stages_json, pattern_json, syllabus_json)
select c.id, 'SBI PO Prelims', 'sbi-po-prelims', 'Revised 2026 SBI PO examination featuring overall-only Prelims cutoff, tough Mains DI/Reasoning, and Descriptive Email/Report tasks.', true, 'https://sbi.co.in/web/careers', '["Prelims","Mains (Obj + Descriptive)","Psychometric, GE & Interview"]'::jsonb, '{"questions":100,"marks":100,"duration_minutes":60,"positive_marks":1,"negative_marks":0.25,"negative_label":"-0.25","summary":"Pre: 100 Qs (40 Eng, 30 Quant, 30 Reas) · 60m | Mains: 170+3 Qs / 230M"}'::jsonb, '[{"stage":"Prelims & Mains","subject":"Reasoning & Computer Aptitude","topics":["Multi-Variable Floor+Flat Puzzles","Machine Input-Output","Coded Syllogism & Critical Reasoning","Computer Fundamentals, OS, Networking & DBMS"]},{"stage":"Prelims & Mains","subject":"Data Analysis & Interpretation","topics":["Missing-Data Caselet DI","Variable-Based Arithmetic","Quantity I/II/III & Data Sufficiency","Number Series & Quadratic Equations"]},{"stage":"Mains","subject":"English Descriptive & GA","topics":["Email, Report & Situation Analysis/Precis","Editorial RC & Sentence Connectors","RBI Circulars, Basel Norms, Economy & Budget"]}]'::jsonb
from public.exam_categories c
where c.slug = 'banking'
  and not exists (select 1 from public.exams e where e.slug = 'sbi-po-prelims');
update public.exams
set
  syllabus_json = case when syllabus_json is null or syllabus_json = '[]'::jsonb then '[{"stage":"Prelims & Mains","subject":"Reasoning & Computer Aptitude","topics":["Multi-Variable Floor+Flat Puzzles","Machine Input-Output","Coded Syllogism & Critical Reasoning","Computer Fundamentals, OS, Networking & DBMS"]},{"stage":"Prelims & Mains","subject":"Data Analysis & Interpretation","topics":["Missing-Data Caselet DI","Variable-Based Arithmetic","Quantity I/II/III & Data Sufficiency","Number Series & Quadratic Equations"]},{"stage":"Mains","subject":"English Descriptive & GA","topics":["Email, Report & Situation Analysis/Precis","Editorial RC & Sentence Connectors","RBI Circulars, Basel Norms, Economy & Budget"]}]'::jsonb else syllabus_json end,
  stages_json = case when stages_json is null or stages_json = '[]'::jsonb then '["Prelims","Mains (Obj + Descriptive)","Psychometric, GE & Interview"]'::jsonb else stages_json end,
  official_source_url = coalesce(nullif(official_source_url, ''), 'https://sbi.co.in/web/careers'),
  description = coalesce(nullif(description, ''), 'Revised 2026 SBI PO examination featuring overall-only Prelims cutoff, tough Mains DI/Reasoning, and Descriptive Email/Report tasks.')
where slug = 'sbi-po-prelims';

insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'English Language', 'english-language', 40, 40, 1
from public.exams e
where e.slug = 'sbi-po-prelims'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'english-language' or lower(s.name) = lower('English Language'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Quantitative Aptitude', 'quantitative-aptitude', 30, 30, 2
from public.exams e
where e.slug = 'sbi-po-prelims'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'quantitative-aptitude' or lower(s.name) = lower('Quantitative Aptitude'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Reasoning Ability', 'reasoning-ability', 30, 30, 3
from public.exams e
where e.slug = 'sbi-po-prelims'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'reasoning-ability' or lower(s.name) = lower('Reasoning Ability'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General / Banking Knowledge (Mains)', 'general-banking-knowledge', 60, 60, 4
from public.exams e
where e.slug = 'sbi-po-prelims'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'general-banking-knowledge' or lower(s.name) = lower('General / Banking Knowledge (Mains)'))
  );

insert into public.exams (category_id, name, slug, description, is_active, official_source_url, stages_json, pattern_json, syllabus_json)
select c.id, 'IBPS Clerk / CSA', 'ibps-clerk', 'Revised CRP CSA-XVI pattern: 100-question Prelims and 160-question Mains (200M / 125m) with no interview, followed by LLPT.', true, 'https://www.ibps.in', '["Prelims","Mains (160 Qs)","LLPT"]'::jsonb, '{"questions":100,"marks":100,"duration_minutes":60,"positive_marks":1,"negative_marks":0.25,"negative_label":"-0.25","summary":"Pre: 100 Qs / 60m | Mains: 160 Qs / 200M / 125m · -1/4th"}'::jsonb, '[{"stage":"Prelims & Mains","subject":"Numerical Ability","topics":["Simplification & Approximation","Number Series & Quadratic","Arithmetic & 2-Layer DI","Mensuration & Probability"]},{"stage":"Prelims & Mains","subject":"Reasoning & Financial Awareness","topics":["Puzzles, Seating & Syllogism","Inequalities, Coding & Input-Output","RBI, SEBI, IRDAI, Budget & Static GK","Computer Aptitude Basics"]}]'::jsonb
from public.exam_categories c
where c.slug = 'banking'
  and not exists (select 1 from public.exams e where e.slug = 'ibps-clerk');
update public.exams
set
  syllabus_json = case when syllabus_json is null or syllabus_json = '[]'::jsonb then '[{"stage":"Prelims & Mains","subject":"Numerical Ability","topics":["Simplification & Approximation","Number Series & Quadratic","Arithmetic & 2-Layer DI","Mensuration & Probability"]},{"stage":"Prelims & Mains","subject":"Reasoning & Financial Awareness","topics":["Puzzles, Seating & Syllogism","Inequalities, Coding & Input-Output","RBI, SEBI, IRDAI, Budget & Static GK","Computer Aptitude Basics"]}]'::jsonb else syllabus_json end,
  stages_json = case when stages_json is null or stages_json = '[]'::jsonb then '["Prelims","Mains (160 Qs)","LLPT"]'::jsonb else stages_json end,
  official_source_url = coalesce(nullif(official_source_url, ''), 'https://www.ibps.in'),
  description = coalesce(nullif(description, ''), 'Revised CRP CSA-XVI pattern: 100-question Prelims and 160-question Mains (200M / 125m) with no interview, followed by LLPT.')
where slug = 'ibps-clerk';

insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'English Language', 'english-language', 30, 30, 1
from public.exams e
where e.slug = 'ibps-clerk'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'english-language' or lower(s.name) = lower('English Language'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Numerical Ability', 'numerical-ability', 35, 35, 2
from public.exams e
where e.slug = 'ibps-clerk'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'numerical-ability' or lower(s.name) = lower('Numerical Ability'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Reasoning Ability', 'reasoning-ability', 35, 35, 3
from public.exams e
where e.slug = 'ibps-clerk'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'reasoning-ability' or lower(s.name) = lower('Reasoning Ability'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General / Financial Awareness (Mains)', 'financial-awareness', 40, 40, 4
from public.exams e
where e.slug = 'ibps-clerk'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'financial-awareness' or lower(s.name) = lower('General / Financial Awareness (Mains)'))
  );

insert into public.exams (category_id, name, slug, description, is_active, official_source_url, stages_json, pattern_json, syllabus_json)
select c.id, 'SBI Clerk (Junior Associate)', 'sbi-clerk', 'High-speed clerical recruitment with no sectional cut-offs in Prelims (100 Qs) and Mains (190 Qs / 200M) plus qualifying LPT.', true, 'https://sbi.co.in/web/careers', '["Prelims","Mains (190 Qs)","LPT"]'::jsonb, '{"questions":100,"marks":100,"duration_minutes":60,"positive_marks":1,"negative_marks":0.25,"negative_label":"-0.25","summary":"Pre: 100 Qs / 60m | Mains: 190 Qs / 200M / 160m · -0.25"}'::jsonb, '[{"stage":"Prelims & Mains","subject":"Quant, Reasoning & English","topics":["Simplification, Series & Quadratic","DI & Full Arithmetic","Puzzles, Seating, Syllogism & Coding","RC, Cloze, Error Spotting & Column Matching"]},{"stage":"Mains","subject":"Financial Awareness","topics":["National/International Current Affairs","Banking Terms & Economy","Reports, Indexes & Static GK"]}]'::jsonb
from public.exam_categories c
where c.slug = 'banking'
  and not exists (select 1 from public.exams e where e.slug = 'sbi-clerk');
update public.exams
set
  syllabus_json = case when syllabus_json is null or syllabus_json = '[]'::jsonb then '[{"stage":"Prelims & Mains","subject":"Quant, Reasoning & English","topics":["Simplification, Series & Quadratic","DI & Full Arithmetic","Puzzles, Seating, Syllogism & Coding","RC, Cloze, Error Spotting & Column Matching"]},{"stage":"Mains","subject":"Financial Awareness","topics":["National/International Current Affairs","Banking Terms & Economy","Reports, Indexes & Static GK"]}]'::jsonb else syllabus_json end,
  stages_json = case when stages_json is null or stages_json = '[]'::jsonb then '["Prelims","Mains (190 Qs)","LPT"]'::jsonb else stages_json end,
  official_source_url = coalesce(nullif(official_source_url, ''), 'https://sbi.co.in/web/careers'),
  description = coalesce(nullif(description, ''), 'High-speed clerical recruitment with no sectional cut-offs in Prelims (100 Qs) and Mains (190 Qs / 200M) plus qualifying LPT.')
where slug = 'sbi-clerk';

insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'English Language', 'english-language', 30, 30, 1
from public.exams e
where e.slug = 'sbi-clerk'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'english-language' or lower(s.name) = lower('English Language'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Numerical Ability', 'numerical-ability', 35, 35, 2
from public.exams e
where e.slug = 'sbi-clerk'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'numerical-ability' or lower(s.name) = lower('Numerical Ability'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Reasoning Ability', 'reasoning-ability', 35, 35, 3
from public.exams e
where e.slug = 'sbi-clerk'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'reasoning-ability' or lower(s.name) = lower('Reasoning Ability'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General / Financial Awareness (Mains)', 'financial-awareness', 50, 50, 4
from public.exams e
where e.slug = 'sbi-clerk'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'financial-awareness' or lower(s.name) = lower('General / Financial Awareness (Mains)'))
  );

insert into public.exams (category_id, name, slug, description, is_active, official_source_url, stages_json, pattern_json, syllabus_json)
select c.id, 'IBPS RRB PO (Scale I)', 'ibps-rrb-po', 'Regional Rural Bank Officer Scale I recruitment with no English in Prelims and Hindi/English language choice in Mains.', true, 'https://www.ibps.in', '["Prelims (80 Qs)","Mains (200 Qs)","Interview"]'::jsonb, '{"questions":80,"marks":80,"duration_minutes":45,"positive_marks":1,"negative_marks":0.25,"negative_label":"-0.25","summary":"Pre: 80 Qs (40 Reas, 40 Quant) · 45m | Mains: 200 Qs / 200M · -0.25"}'::jsonb, '[{"stage":"Prelims & Mains","subject":"Reasoning & Quant","topics":["Puzzles, Seating & Input-Output","Inequalities, Syllogism & Coding","Simplification, Series & Quadratic","DI, Arithmetic, P&C & Probability"]},{"stage":"Mains","subject":"Computer, GA & Language","topics":["OS, DBMS, Networking, MS Office & Cyber Security","Rural Banking, RRBs, RBI & Current Affairs","English RC/Cloze or Hindi व्याकरण व गद्यांश"]}]'::jsonb
from public.exam_categories c
where c.slug = 'banking'
  and not exists (select 1 from public.exams e where e.slug = 'ibps-rrb-po');
update public.exams
set
  syllabus_json = case when syllabus_json is null or syllabus_json = '[]'::jsonb then '[{"stage":"Prelims & Mains","subject":"Reasoning & Quant","topics":["Puzzles, Seating & Input-Output","Inequalities, Syllogism & Coding","Simplification, Series & Quadratic","DI, Arithmetic, P&C & Probability"]},{"stage":"Mains","subject":"Computer, GA & Language","topics":["OS, DBMS, Networking, MS Office & Cyber Security","Rural Banking, RRBs, RBI & Current Affairs","English RC/Cloze or Hindi व्याकरण व गद्यांश"]}]'::jsonb else syllabus_json end,
  stages_json = case when stages_json is null or stages_json = '[]'::jsonb then '["Prelims (80 Qs)","Mains (200 Qs)","Interview"]'::jsonb else stages_json end,
  official_source_url = coalesce(nullif(official_source_url, ''), 'https://www.ibps.in'),
  description = coalesce(nullif(description, ''), 'Regional Rural Bank Officer Scale I recruitment with no English in Prelims and Hindi/English language choice in Mains.')
where slug = 'ibps-rrb-po';

insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Reasoning Ability', 'reasoning-ability', 40, 40, 1
from public.exams e
where e.slug = 'ibps-rrb-po'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'reasoning-ability' or lower(s.name) = lower('Reasoning Ability'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Quantitative Aptitude', 'quantitative-aptitude', 40, 40, 2
from public.exams e
where e.slug = 'ibps-rrb-po'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'quantitative-aptitude' or lower(s.name) = lower('Quantitative Aptitude'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Computer Knowledge (Mains)', 'computer-knowledge', 40, 20, 3
from public.exams e
where e.slug = 'ibps-rrb-po'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'computer-knowledge' or lower(s.name) = lower('Computer Knowledge (Mains)'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General Awareness (Mains)', 'general-awareness', 40, 40, 4
from public.exams e
where e.slug = 'ibps-rrb-po'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'general-awareness' or lower(s.name) = lower('General Awareness (Mains)'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'English / Hindi Language (Mains)', 'english-hindi-language', 40, 40, 5
from public.exams e
where e.slug = 'ibps-rrb-po'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'english-hindi-language' or lower(s.name) = lower('English / Hindi Language (Mains)'))
  );

insert into public.exams (category_id, name, slug, description, is_active, official_source_url, stages_json, pattern_json, syllabus_json)
select c.id, 'IBPS RRB Clerk (Office Assistant)', 'ibps-rrb-clerk', 'High-speed Office Assistant (Multipurpose) exam with no interview; final merit strictly on Mains normalized score.', true, 'https://www.ibps.in', '["Prelims (80 Qs)","Mains (200 Qs)"]'::jsonb, '{"questions":80,"marks":80,"duration_minutes":45,"positive_marks":1,"negative_marks":0.25,"negative_label":"-0.25","summary":"Pre: 80 Qs (40 Reas, 40 Num) · 45m | Mains: 200 Qs / 200M (No Interview)"}'::jsonb, '[{"stage":"Prelims & Mains","subject":"Core RRB Clerk","topics":["Speed Simplification & Series","Arithmetic & Tabular/Bar DI","Linear/Circular Seating & Puzzles","Computer Knowledge & Rural Banking GA","English or Hindi Language"]}]'::jsonb
from public.exam_categories c
where c.slug = 'banking'
  and not exists (select 1 from public.exams e where e.slug = 'ibps-rrb-clerk');
update public.exams
set
  syllabus_json = case when syllabus_json is null or syllabus_json = '[]'::jsonb then '[{"stage":"Prelims & Mains","subject":"Core RRB Clerk","topics":["Speed Simplification & Series","Arithmetic & Tabular/Bar DI","Linear/Circular Seating & Puzzles","Computer Knowledge & Rural Banking GA","English or Hindi Language"]}]'::jsonb else syllabus_json end,
  stages_json = case when stages_json is null or stages_json = '[]'::jsonb then '["Prelims (80 Qs)","Mains (200 Qs)"]'::jsonb else stages_json end,
  official_source_url = coalesce(nullif(official_source_url, ''), 'https://www.ibps.in'),
  description = coalesce(nullif(description, ''), 'High-speed Office Assistant (Multipurpose) exam with no interview; final merit strictly on Mains normalized score.')
where slug = 'ibps-rrb-clerk';

insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Reasoning Ability', 'reasoning-ability', 40, 40, 1
from public.exams e
where e.slug = 'ibps-rrb-clerk'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'reasoning-ability' or lower(s.name) = lower('Reasoning Ability'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Numerical Ability', 'numerical-ability', 40, 40, 2
from public.exams e
where e.slug = 'ibps-rrb-clerk'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'numerical-ability' or lower(s.name) = lower('Numerical Ability'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Computer Knowledge (Mains)', 'computer-knowledge', 40, 20, 3
from public.exams e
where e.slug = 'ibps-rrb-clerk'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'computer-knowledge' or lower(s.name) = lower('Computer Knowledge (Mains)'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General Awareness (Mains)', 'general-awareness', 40, 40, 4
from public.exams e
where e.slug = 'ibps-rrb-clerk'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'general-awareness' or lower(s.name) = lower('General Awareness (Mains)'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'English / Hindi Language (Mains)', 'english-hindi-language', 40, 40, 5
from public.exams e
where e.slug = 'ibps-rrb-clerk'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'english-hindi-language' or lower(s.name) = lower('English / Hindi Language (Mains)'))
  );

insert into public.exams (category_id, name, slug, description, is_active, official_source_url, stages_json, pattern_json, syllabus_json)
select c.id, 'RBI Grade B', 'rbi-grade-b', 'Premier banking regulator Officer exam featuring high-weightage Phase 1 GA (80M) and Phase 2 ESI, English, and FM.', true, 'https://opportunities.rbi.org.in', '["Phase 1 (200 Qs)","Phase 2 (ESI, Eng, FM)","Interview (75M)"]'::jsonb, '{"questions":200,"marks":200,"duration_minutes":120,"positive_marks":1,"negative_marks":0.25,"negative_label":"-0.25","summary":"Phase 1: 200 Qs / 200M / 120m | Phase 2: 300M (ESI, Eng, FM) + Interview 75M"}'::jsonb, '[{"stage":"Phase 2","subject":"Economic & Social Issues (ESI)","topics":["GDP, HDI & SDGs","Inflation (CPI/WPI)","Monetary & Fiscal Policy","Globalisation, BoP, IMF/WTO","Poverty, Urbanisation, Budget & Survey"]},{"stage":"Phase 2","subject":"Finance & Management (FM)","topics":["Indian Financial System & Regulators","Money & Capital Markets","NPAs & Basel Norms","Motivation & Leadership Theories","Corporate Governance & Ethics","Communication & Conflict Management"]}]'::jsonb
from public.exam_categories c
where c.slug = 'banking'
  and not exists (select 1 from public.exams e where e.slug = 'rbi-grade-b');
update public.exams
set
  syllabus_json = case when syllabus_json is null or syllabus_json = '[]'::jsonb then '[{"stage":"Phase 2","subject":"Economic & Social Issues (ESI)","topics":["GDP, HDI & SDGs","Inflation (CPI/WPI)","Monetary & Fiscal Policy","Globalisation, BoP, IMF/WTO","Poverty, Urbanisation, Budget & Survey"]},{"stage":"Phase 2","subject":"Finance & Management (FM)","topics":["Indian Financial System & Regulators","Money & Capital Markets","NPAs & Basel Norms","Motivation & Leadership Theories","Corporate Governance & Ethics","Communication & Conflict Management"]}]'::jsonb else syllabus_json end,
  stages_json = case when stages_json is null or stages_json = '[]'::jsonb then '["Phase 1 (200 Qs)","Phase 2 (ESI, Eng, FM)","Interview (75M)"]'::jsonb else stages_json end,
  official_source_url = coalesce(nullif(official_source_url, ''), 'https://opportunities.rbi.org.in'),
  description = coalesce(nullif(description, ''), 'Premier banking regulator Officer exam featuring high-weightage Phase 1 GA (80M) and Phase 2 ESI, English, and FM.')
where slug = 'rbi-grade-b';

insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General Awareness', 'general-awareness', 80, 80, 1
from public.exams e
where e.slug = 'rbi-grade-b'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'general-awareness' or lower(s.name) = lower('General Awareness'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Reasoning Ability', 'reasoning-ability', 60, 60, 2
from public.exams e
where e.slug = 'rbi-grade-b'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'reasoning-ability' or lower(s.name) = lower('Reasoning Ability'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Quantitative Aptitude', 'quantitative-aptitude', 30, 30, 3
from public.exams e
where e.slug = 'rbi-grade-b'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'quantitative-aptitude' or lower(s.name) = lower('Quantitative Aptitude'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'English Language', 'english-language', 30, 30, 4
from public.exams e
where e.slug = 'rbi-grade-b'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'english-language' or lower(s.name) = lower('English Language'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Economic & Social Issues (Phase 2)', 'economic-social-issues', 30, 100, 5
from public.exams e
where e.slug = 'rbi-grade-b'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'economic-social-issues' or lower(s.name) = lower('Economic & Social Issues (Phase 2)'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Finance & Management (Phase 2)', 'finance-management', 30, 100, 6
from public.exams e
where e.slug = 'rbi-grade-b'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'finance-management' or lower(s.name) = lower('Finance & Management (Phase 2)'))
  );

insert into public.exams (category_id, name, slug, description, is_active, official_source_url, stages_json, pattern_json, syllabus_json)
select c.id, 'RBI Assistant', 'rbi-assistant', 'Fast-paced Reserve Bank Assistant exam across Prelims (100 Qs), Mains (200 Qs with Computer), and LPT.', true, 'https://opportunities.rbi.org.in', '["Prelims (100 Qs)","Mains (200 Qs)","LPT"]'::jsonb, '{"questions":100,"marks":100,"duration_minutes":60,"positive_marks":1,"negative_marks":0.25,"negative_label":"-0.25","summary":"Pre: 100 Qs / 60m | Mains: 200 Qs / 200M / 135m + LPT · -0.25"}'::jsonb, '[{"stage":"Prelims & Mains","subject":"Core Syllabus","topics":["Simplification, Series, HCF/LCM & DI","Puzzles, Seating, Syllogism & Coding","RC, Cloze & Error Detection","Computer Basics, Networking, MS Office & Viruses","RBI Banking Terms & Current Affairs"]}]'::jsonb
from public.exam_categories c
where c.slug = 'banking'
  and not exists (select 1 from public.exams e where e.slug = 'rbi-assistant');
update public.exams
set
  syllabus_json = case when syllabus_json is null or syllabus_json = '[]'::jsonb then '[{"stage":"Prelims & Mains","subject":"Core Syllabus","topics":["Simplification, Series, HCF/LCM & DI","Puzzles, Seating, Syllogism & Coding","RC, Cloze & Error Detection","Computer Basics, Networking, MS Office & Viruses","RBI Banking Terms & Current Affairs"]}]'::jsonb else syllabus_json end,
  stages_json = case when stages_json is null or stages_json = '[]'::jsonb then '["Prelims (100 Qs)","Mains (200 Qs)","LPT"]'::jsonb else stages_json end,
  official_source_url = coalesce(nullif(official_source_url, ''), 'https://opportunities.rbi.org.in'),
  description = coalesce(nullif(description, ''), 'Fast-paced Reserve Bank Assistant exam across Prelims (100 Qs), Mains (200 Qs with Computer), and LPT.')
where slug = 'rbi-assistant';

insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'English Language', 'english-language', 30, 30, 1
from public.exams e
where e.slug = 'rbi-assistant'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'english-language' or lower(s.name) = lower('English Language'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Numerical Ability', 'numerical-ability', 35, 35, 2
from public.exams e
where e.slug = 'rbi-assistant'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'numerical-ability' or lower(s.name) = lower('Numerical Ability'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Reasoning Ability', 'reasoning-ability', 35, 35, 3
from public.exams e
where e.slug = 'rbi-assistant'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'reasoning-ability' or lower(s.name) = lower('Reasoning Ability'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Computer Knowledge (Mains)', 'computer-knowledge', 40, 40, 4
from public.exams e
where e.slug = 'rbi-assistant'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'computer-knowledge' or lower(s.name) = lower('Computer Knowledge (Mains)'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General Awareness (Mains)', 'general-awareness', 40, 40, 5
from public.exams e
where e.slug = 'rbi-assistant'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'general-awareness' or lower(s.name) = lower('General Awareness (Mains)'))
  );

insert into public.exams (category_id, name, slug, description, is_active, official_source_url, stages_json, pattern_json, syllabus_json)
select c.id, 'IBPS SO', 'ibps-so', 'Revised 2026 Specialist Officer exam (IT, AFO, Law, HR, Marketing, Rajbhasha) with Professional Knowledge in Prelims & Mains.', true, 'https://www.ibps.in', '["Prelims (100 Qs / 125M)","Mains (Obj + Desc)","Interview"]'::jsonb, '{"questions":100,"marks":125,"duration_minutes":80,"positive_marks":1,"negative_marks":0.25,"negative_label":"-0.25","summary":"Revised 2026 Pre: 100 Qs / 125M / 80m (incl. PK) | Mains: 150+2 Qs / 225M"}'::jsonb, '[{"stage":"Mains","subject":"IT Officer","topics":["DBMS & SQL","OSI/TCP-IP Networking","Operating Systems","Data Structures & Algorithms","Software Engineering","OOP & Computer Organization"]},{"stage":"Mains","subject":"Law, HR, Marketing, AFO & Rajbhasha","topics":["SARFAESI, PMLA, Banking Regulation & NI Act","HRD, Labour Laws & OB","Market Segmentation & PLC","Soil Science, Agronomy & Animal Husbandry","Official Language Rules & Translation"]}]'::jsonb
from public.exam_categories c
where c.slug = 'banking'
  and not exists (select 1 from public.exams e where e.slug = 'ibps-so');
update public.exams
set
  syllabus_json = case when syllabus_json is null or syllabus_json = '[]'::jsonb then '[{"stage":"Mains","subject":"IT Officer","topics":["DBMS & SQL","OSI/TCP-IP Networking","Operating Systems","Data Structures & Algorithms","Software Engineering","OOP & Computer Organization"]},{"stage":"Mains","subject":"Law, HR, Marketing, AFO & Rajbhasha","topics":["SARFAESI, PMLA, Banking Regulation & NI Act","HRD, Labour Laws & OB","Market Segmentation & PLC","Soil Science, Agronomy & Animal Husbandry","Official Language Rules & Translation"]}]'::jsonb else syllabus_json end,
  stages_json = case when stages_json is null or stages_json = '[]'::jsonb then '["Prelims (100 Qs / 125M)","Mains (Obj + Desc)","Interview"]'::jsonb else stages_json end,
  official_source_url = coalesce(nullif(official_source_url, ''), 'https://www.ibps.in'),
  description = coalesce(nullif(description, ''), 'Revised 2026 Specialist Officer exam (IT, AFO, Law, HR, Marketing, Rajbhasha) with Professional Knowledge in Prelims & Mains.')
where slug = 'ibps-so';

insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'English Language', 'english-language', 25, 25, 1
from public.exams e
where e.slug = 'ibps-so'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'english-language' or lower(s.name) = lower('English Language'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Reasoning', 'reasoning', 25, 25, 2
from public.exams e
where e.slug = 'ibps-so'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'reasoning' or lower(s.name) = lower('Reasoning'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Quantitative Aptitude / GA', 'quant-or-ga', 25, 25, 3
from public.exams e
where e.slug = 'ibps-so'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'quant-or-ga' or lower(s.name) = lower('Quantitative Aptitude / GA'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Professional Knowledge', 'professional-knowledge', 25, 50, 4
from public.exams e
where e.slug = 'ibps-so'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'professional-knowledge' or lower(s.name) = lower('Professional Knowledge'))
  );

insert into public.exams (category_id, name, slug, description, is_active, official_source_url, stages_json, pattern_json, syllabus_json)
select c.id, 'NABARD Grade A', 'nabard-grade-a', 'Assistant Manager (RDBS) examination featuring ESI & ARD merit sections alongside qualifying aptitude papers.', true, 'https://www.nabard.org', '["Phase 1 (200 Qs)","Phase 2 (English + ESI/ARD)","Interview (50M)"]'::jsonb, '{"questions":200,"marks":200,"duration_minutes":120,"positive_marks":1,"negative_marks":0.25,"negative_label":"-0.25","summary":"Phase 1: 200 Qs / 200M / 120m (No Sec. Timer) | Phase 2: 200M · -1/4th"}'::jsonb, '[{"stage":"Phase 1 & 2","subject":"Agriculture & Rural Development (ARD)","topics":["Soil & Water Conservation","Agronomy & Horticulture","Animal Husbandry & Fisheries","Rural Credit & NABARD Schemes","Forestry & Farm Engineering"]},{"stage":"Phase 1 & 2","subject":"ESI & Descriptive English","topics":["Indian Economy & Fiscal/Monetary Policy","Sustainable Development & Social Justice","Essay, Precis & Comprehension"]}]'::jsonb
from public.exam_categories c
where c.slug = 'banking'
  and not exists (select 1 from public.exams e where e.slug = 'nabard-grade-a');
update public.exams
set
  syllabus_json = case when syllabus_json is null or syllabus_json = '[]'::jsonb then '[{"stage":"Phase 1 & 2","subject":"Agriculture & Rural Development (ARD)","topics":["Soil & Water Conservation","Agronomy & Horticulture","Animal Husbandry & Fisheries","Rural Credit & NABARD Schemes","Forestry & Farm Engineering"]},{"stage":"Phase 1 & 2","subject":"ESI & Descriptive English","topics":["Indian Economy & Fiscal/Monetary Policy","Sustainable Development & Social Justice","Essay, Precis & Comprehension"]}]'::jsonb else syllabus_json end,
  stages_json = case when stages_json is null or stages_json = '[]'::jsonb then '["Phase 1 (200 Qs)","Phase 2 (English + ESI/ARD)","Interview (50M)"]'::jsonb else stages_json end,
  official_source_url = coalesce(nullif(official_source_url, ''), 'https://www.nabard.org'),
  description = coalesce(nullif(description, ''), 'Assistant Manager (RDBS) examination featuring ESI & ARD merit sections alongside qualifying aptitude papers.')
where slug = 'nabard-grade-a';

insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General Awareness', 'general-awareness', 20, 20, 1
from public.exams e
where e.slug = 'nabard-grade-a'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'general-awareness' or lower(s.name) = lower('General Awareness'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Economic & Social Issues (ESI)', 'economic-social-issues', 40, 40, 2
from public.exams e
where e.slug = 'nabard-grade-a'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'economic-social-issues' or lower(s.name) = lower('Economic & Social Issues (ESI)'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Agriculture & Rural Development (ARD)', 'agriculture-rural-development', 40, 40, 3
from public.exams e
where e.slug = 'nabard-grade-a'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'agriculture-rural-development' or lower(s.name) = lower('Agriculture & Rural Development (ARD)'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Reasoning & Quant', 'reasoning-quant', 40, 40, 4
from public.exams e
where e.slug = 'nabard-grade-a'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'reasoning-quant' or lower(s.name) = lower('Reasoning & Quant'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'English, Computer & Decision Making', 'english-computer-dm', 60, 60, 5
from public.exams e
where e.slug = 'nabard-grade-a'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'english-computer-dm' or lower(s.name) = lower('English, Computer & Decision Making'))
  );

-- Category: UPSC & State PSC (upsc-state-psc)
insert into public.exam_categories (name, slug, display_order)
select 'UPSC & State PSC', 'upsc-state-psc', 5
where not exists (select 1 from public.exam_categories where slug = 'upsc-state-psc');

insert into public.exams (category_id, name, slug, description, is_active, official_source_url, stages_json, pattern_json, syllabus_json)
select c.id, 'UPSC CSE Prelims', 'upsc-cse-prelims', 'Civil Services Examination (IAS/IPS/IFS) Prelims GS Paper I and qualifying CSAT Paper II (33%).', true, 'https://upsc.gov.in', '["Prelims (GS + CSAT)","Mains (9 Papers)","Personality Test (275M)"]'::jsonb, '{"questions":180,"marks":400,"duration_minutes":240,"positive_marks":2,"negative_marks":0.66,"negative_label":"-1/3","summary":"GS1: 100 Qs / 200M (-0.66) | CSAT: 80 Qs / 200M (-0.83, 33% Qual.)"}'::jsonb, '[{"stage":"Prelims","subject":"General Studies Paper I","topics":["Current Events","History & Indian National Movement","Indian & World Geography","Polity, Constitution & Governance","Economic & Social Development","Environment, Biodiversity & Climate","General Science"]},{"stage":"Prelims","subject":"CSAT Paper II","topics":["Comprehension","Logical Reasoning & Analytical Ability","Decision Making","General Mental Ability","Basic Numeracy (Class X)","Data Interpretation"]},{"stage":"Mains","subject":"GS Papers I–IV & Essay","topics":["Heritage, History, Society & Geography","Constitution, Governance, Social Justice & IR","Economy, Agriculture, S&T, Environment & Security","Ethics, Integrity & Case Studies"]}]'::jsonb
from public.exam_categories c
where c.slug = 'upsc-state-psc'
  and not exists (select 1 from public.exams e where e.slug = 'upsc-cse-prelims');
update public.exams
set
  syllabus_json = case when syllabus_json is null or syllabus_json = '[]'::jsonb then '[{"stage":"Prelims","subject":"General Studies Paper I","topics":["Current Events","History & Indian National Movement","Indian & World Geography","Polity, Constitution & Governance","Economic & Social Development","Environment, Biodiversity & Climate","General Science"]},{"stage":"Prelims","subject":"CSAT Paper II","topics":["Comprehension","Logical Reasoning & Analytical Ability","Decision Making","General Mental Ability","Basic Numeracy (Class X)","Data Interpretation"]},{"stage":"Mains","subject":"GS Papers I–IV & Essay","topics":["Heritage, History, Society & Geography","Constitution, Governance, Social Justice & IR","Economy, Agriculture, S&T, Environment & Security","Ethics, Integrity & Case Studies"]}]'::jsonb else syllabus_json end,
  stages_json = case when stages_json is null or stages_json = '[]'::jsonb then '["Prelims (GS + CSAT)","Mains (9 Papers)","Personality Test (275M)"]'::jsonb else stages_json end,
  official_source_url = coalesce(nullif(official_source_url, ''), 'https://upsc.gov.in'),
  description = coalesce(nullif(description, ''), 'Civil Services Examination (IAS/IPS/IFS) Prelims GS Paper I and qualifying CSAT Paper II (33%).')
where slug = 'upsc-cse-prelims';

insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General Studies Paper I', 'gs-paper-i', 100, 200, 1
from public.exams e
where e.slug = 'upsc-cse-prelims'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'gs-paper-i' or lower(s.name) = lower('General Studies Paper I'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'CSAT Paper II', 'csat-paper-ii', 80, 200, 2
from public.exams e
where e.slug = 'upsc-cse-prelims'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'csat-paper-ii' or lower(s.name) = lower('CSAT Paper II'))
  );

insert into public.exams (category_id, name, slug, description, is_active, official_source_url, stages_json, pattern_json, syllabus_json)
select c.id, 'UPSC Indian Forest Service (IFoS)', 'upsc-ifos', 'Indian Forest Service sharing CSE Prelims with 6 descriptive English-only Mains papers and 300M interview.', true, 'https://upsc.gov.in', '["Common Prelims","Mains (6 Papers)","Interview (300M)"]'::jsonb, '{"questions":180,"marks":1700,"duration_minutes":240,"positive_marks":2,"negative_marks":0.66,"negative_label":"-1/3 (Prelims)","summary":"Common CSE Prelims | Mains: 1400M (Eng.) + Interview 300M = 1700M"}'::jsonb, '[{"stage":"Mains","subject":"Core & Optional","topics":["General English (Essay, Precis, Grammar)","General Knowledge (CA, Polity, History, Geography)","Two Approved Science/Forestry/Engg. Optionals"]}]'::jsonb
from public.exam_categories c
where c.slug = 'upsc-state-psc'
  and not exists (select 1 from public.exams e where e.slug = 'upsc-ifos');
update public.exams
set
  syllabus_json = case when syllabus_json is null or syllabus_json = '[]'::jsonb then '[{"stage":"Mains","subject":"Core & Optional","topics":["General English (Essay, Precis, Grammar)","General Knowledge (CA, Polity, History, Geography)","Two Approved Science/Forestry/Engg. Optionals"]}]'::jsonb else syllabus_json end,
  stages_json = case when stages_json is null or stages_json = '[]'::jsonb then '["Common Prelims","Mains (6 Papers)","Interview (300M)"]'::jsonb else stages_json end,
  official_source_url = coalesce(nullif(official_source_url, ''), 'https://upsc.gov.in'),
  description = coalesce(nullif(description, ''), 'Indian Forest Service sharing CSE Prelims with 6 descriptive English-only Mains papers and 300M interview.')
where slug = 'upsc-ifos';

insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General English (Mains Paper I)', 'general-english', 4, 300, 1
from public.exams e
where e.slug = 'upsc-ifos'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'general-english' or lower(s.name) = lower('General English (Mains Paper I)'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General Knowledge (Mains Paper II)', 'general-knowledge', 6, 300, 2
from public.exams e
where e.slug = 'upsc-ifos'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'general-knowledge' or lower(s.name) = lower('General Knowledge (Mains Paper II)'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Optional Subjects (Papers III–VI)', 'optional-subjects', 4, 800, 3
from public.exams e
where e.slug = 'upsc-ifos'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'optional-subjects' or lower(s.name) = lower('Optional Subjects (Papers III–VI)'))
  );

insert into public.exams (category_id, name, slug, description, is_active, official_source_url, stages_json, pattern_json, syllabus_json)
select c.id, 'UPSC ESE / IES', 'upsc-ese', 'Engineering Services Exam for Civil, Mechanical, Electrical, and E&TC Group A officers (1300M total merit).', true, 'https://upsc.gov.in', '["Prelims (500M)","Mains Conv. (600M)","Interview (200M)"]'::jsonb, '{"questions":250,"marks":500,"duration_minutes":300,"positive_marks":2,"negative_marks":0.66,"negative_label":"-1/3","summary":"Pre: P1 (200M) + P2 (300M) | Mains: 600M | Interview: 200M"}'::jsonb, '[{"stage":"Prelims P1","subject":"GS & Engineering Aptitude","topics":["Current Issues","Logical Reasoning","Engineering Maths","Design, Drawing & Safety","Standards & Quality","Energy, Environment & Project Mgmt.","Material Science, ICT & Ethics"]},{"stage":"Prelims P2 & Mains","subject":"Core Branches","topics":["Civil Engineering","Mechanical Engineering","Electrical Engineering","Electronics & Telecommunication"]}]'::jsonb
from public.exam_categories c
where c.slug = 'upsc-state-psc'
  and not exists (select 1 from public.exams e where e.slug = 'upsc-ese');
update public.exams
set
  syllabus_json = case when syllabus_json is null or syllabus_json = '[]'::jsonb then '[{"stage":"Prelims P1","subject":"GS & Engineering Aptitude","topics":["Current Issues","Logical Reasoning","Engineering Maths","Design, Drawing & Safety","Standards & Quality","Energy, Environment & Project Mgmt.","Material Science, ICT & Ethics"]},{"stage":"Prelims P2 & Mains","subject":"Core Branches","topics":["Civil Engineering","Mechanical Engineering","Electrical Engineering","Electronics & Telecommunication"]}]'::jsonb else syllabus_json end,
  stages_json = case when stages_json is null or stages_json = '[]'::jsonb then '["Prelims (500M)","Mains Conv. (600M)","Interview (200M)"]'::jsonb else stages_json end,
  official_source_url = coalesce(nullif(official_source_url, ''), 'https://upsc.gov.in'),
  description = coalesce(nullif(description, ''), 'Engineering Services Exam for Civil, Mechanical, Electrical, and E&TC Group A officers (1300M total merit).')
where slug = 'upsc-ese';

insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'GS & Engineering Aptitude (P1)', 'gs-engineering-aptitude', 100, 200, 1
from public.exams e
where e.slug = 'upsc-ese'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'gs-engineering-aptitude' or lower(s.name) = lower('GS & Engineering Aptitude (P1)'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Discipline Core Engineering (P2)', 'core-engineering', 150, 300, 2
from public.exams e
where e.slug = 'upsc-ese'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'core-engineering' or lower(s.name) = lower('Discipline Core Engineering (P2)'))
  );

insert into public.exams (category_id, name, slug, description, is_active, official_source_url, stages_json, pattern_json, syllabus_json)
select c.id, 'UPSC CMS (Combined Medical Services)', 'upsc-cms', 'Online CBT for MBBS graduates covering General Medicine, Paediatrics, Surgery, OBG, and PSM (600M merit).', true, 'https://upsc.gov.in', '["Paper I CBT","Paper II CBT","Personality Test (100M)"]'::jsonb, '{"questions":240,"marks":500,"duration_minutes":240,"positive_marks":2.08,"negative_marks":0.69,"negative_label":"-1/3","summary":"P1: 120 Qs / 250M | P2: 120 Qs / 250M | Interview: 100M · -1/3"}'::jsonb, '[{"stage":"Paper I","subject":"General Medicine & Paediatrics","topics":["Cardiology, Respiratory, GI, Neurology","Hematology, Endocrinology & Infectious Diseases","Emergency Care & Psychiatry","Newborn Care, Milestones & Immunization"]},{"stage":"Paper II","subject":"Surgery, OBG & PSM","topics":["General Surgery, ENT, Ophth. & Ortho.","Antenatal, Labour & Gynaecology","Epidemiology, Biostatistics & National Health Programmes"]}]'::jsonb
from public.exam_categories c
where c.slug = 'upsc-state-psc'
  and not exists (select 1 from public.exams e where e.slug = 'upsc-cms');
update public.exams
set
  syllabus_json = case when syllabus_json is null or syllabus_json = '[]'::jsonb then '[{"stage":"Paper I","subject":"General Medicine & Paediatrics","topics":["Cardiology, Respiratory, GI, Neurology","Hematology, Endocrinology & Infectious Diseases","Emergency Care & Psychiatry","Newborn Care, Milestones & Immunization"]},{"stage":"Paper II","subject":"Surgery, OBG & PSM","topics":["General Surgery, ENT, Ophth. & Ortho.","Antenatal, Labour & Gynaecology","Epidemiology, Biostatistics & National Health Programmes"]}]'::jsonb else syllabus_json end,
  stages_json = case when stages_json is null or stages_json = '[]'::jsonb then '["Paper I CBT","Paper II CBT","Personality Test (100M)"]'::jsonb else stages_json end,
  official_source_url = coalesce(nullif(official_source_url, ''), 'https://upsc.gov.in'),
  description = coalesce(nullif(description, ''), 'Online CBT for MBBS graduates covering General Medicine, Paediatrics, Surgery, OBG, and PSM (600M merit).')
where slug = 'upsc-cms';

insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General Medicine & Paediatrics (P1)', 'medicine-paediatrics', 120, 250, 1
from public.exams e
where e.slug = 'upsc-cms'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'medicine-paediatrics' or lower(s.name) = lower('General Medicine & Paediatrics (P1)'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Surgery, OBG & PSM (P2)', 'surgery-obg-psm', 120, 250, 2
from public.exams e
where e.slug = 'upsc-cms'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'surgery-obg-psm' or lower(s.name) = lower('Surgery, OBG & PSM (P2)'))
  );

insert into public.exams (category_id, name, slug, description, is_active, official_source_url, stages_json, pattern_json, syllabus_json)
select c.id, 'UPSC IES / ISS', 'upsc-ies-iss', 'Indian Economic Service & Indian Statistical Service 6-paper examination plus Viva Voce (1200M total).', true, 'https://upsc.gov.in', '["Written (6 Papers - 1000M)","Viva Voce (200M)"]'::jsonb, '{"questions":6,"marks":1000,"duration_minutes":1080,"positive_marks":1,"negative_marks":0.33,"negative_label":"-1/3 (Obj.)","summary":"6 Written Papers (1000M) + Viva Voce (200M) = 1200M"}'::jsonb, '[{"stage":"Written","subject":"IES & ISS","topics":["General English & General Studies (Descriptive)","General Economics I–III & Indian Economics","Statistics I–II (Objective) & III–IV (Descriptive)"]}]'::jsonb
from public.exam_categories c
where c.slug = 'upsc-state-psc'
  and not exists (select 1 from public.exams e where e.slug = 'upsc-ies-iss');
update public.exams
set
  syllabus_json = case when syllabus_json is null or syllabus_json = '[]'::jsonb then '[{"stage":"Written","subject":"IES & ISS","topics":["General English & General Studies (Descriptive)","General Economics I–III & Indian Economics","Statistics I–II (Objective) & III–IV (Descriptive)"]}]'::jsonb else syllabus_json end,
  stages_json = case when stages_json is null or stages_json = '[]'::jsonb then '["Written (6 Papers - 1000M)","Viva Voce (200M)"]'::jsonb else stages_json end,
  official_source_url = coalesce(nullif(official_source_url, ''), 'https://upsc.gov.in'),
  description = coalesce(nullif(description, ''), 'Indian Economic Service & Indian Statistical Service 6-paper examination plus Viva Voce (1200M total).')
where slug = 'upsc-ies-iss';

insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General English & General Studies', 'english-general-studies', 2, 200, 1
from public.exams e
where e.slug = 'upsc-ies-iss'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'english-general-studies' or lower(s.name) = lower('General English & General Studies'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General & Indian Economics (IES)', 'economics', 4, 800, 2
from public.exams e
where e.slug = 'upsc-ies-iss'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'economics' or lower(s.name) = lower('General & Indian Economics (IES)'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Statistics I–IV (ISS)', 'statistics', 4, 800, 3
from public.exams e
where e.slug = 'upsc-ies-iss'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'statistics' or lower(s.name) = lower('Statistics I–IV (ISS)'))
  );

insert into public.exams (category_id, name, slug, description, is_active, official_source_url, stages_json, pattern_json, syllabus_json)
select c.id, 'UPSC Combined Geo-Scientist (CGSE)', 'upsc-geo-scientist', 'Three-stage English-only recruitment for GSI & CGWB across Geology, Geophysics, and Chemistry streams.', true, 'https://upsc.gov.in', '["Prelims (400M)","Mains (600M)","Interview (200M)"]'::jsonb, '{"questions":200,"marks":400,"duration_minutes":240,"positive_marks":2,"negative_marks":0.66,"negative_label":"-1/3","summary":"Pre: 400M (-1/3) | Mains: 3×200M Conv. | Interview: 200M = 1200M"}'::jsonb, '[{"stage":"Prelims & Mains","subject":"Stream Papers","topics":["General Studies (Prelims)","Geology / Geophysics / Chemistry (Prelims & 3 Descriptive Mains Papers)"]}]'::jsonb
from public.exam_categories c
where c.slug = 'upsc-state-psc'
  and not exists (select 1 from public.exams e where e.slug = 'upsc-geo-scientist');
update public.exams
set
  syllabus_json = case when syllabus_json is null or syllabus_json = '[]'::jsonb then '[{"stage":"Prelims & Mains","subject":"Stream Papers","topics":["General Studies (Prelims)","Geology / Geophysics / Chemistry (Prelims & 3 Descriptive Mains Papers)"]}]'::jsonb else syllabus_json end,
  stages_json = case when stages_json is null or stages_json = '[]'::jsonb then '["Prelims (400M)","Mains (600M)","Interview (200M)"]'::jsonb else stages_json end,
  official_source_url = coalesce(nullif(official_source_url, ''), 'https://upsc.gov.in'),
  description = coalesce(nullif(description, ''), 'Three-stage English-only recruitment for GSI & CGWB across Geology, Geophysics, and Chemistry streams.')
where slug = 'upsc-geo-scientist';

insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General Studies (Prelims P1)', 'general-studies', 100, 100, 1
from public.exams e
where e.slug = 'upsc-geo-scientist'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'general-studies' or lower(s.name) = lower('General Studies (Prelims P1)'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Geology / Geophysics / Chemistry (P2)', 'stream-subject', 120, 300, 2
from public.exams e
where e.slug = 'upsc-geo-scientist'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'stream-subject' or lower(s.name) = lower('Geology / Geophysics / Chemistry (P2)'))
  );

-- Category: Teaching (teaching)
insert into public.exam_categories (name, slug, display_order)
select 'Teaching', 'teaching', 6
where not exists (select 1 from public.exam_categories where slug = 'teaching');

insert into public.exams (category_id, name, slug, description, is_active, official_source_url, stages_json, pattern_json, syllabus_json)
select c.id, 'CTET Paper I & II', 'ctet', 'CBSE Central Teacher Eligibility Test for Classes 1–5 (Paper I) and 6–8 (Paper II) with no negative marking.', true, 'https://ctet.nic.in', '["Paper I (1–5)","Paper II (6–8)"]'::jsonb, '{"questions":150,"marks":150,"duration_minutes":150,"positive_marks":1,"negative_marks":0,"negative_label":"0 Negative","summary":"150 Qs · 150 Marks · 150 Min · +1 / No Negative"}'::jsonb, '[{"stage":"Paper I & II","subject":"CDP & Pedagogy","topics":["Growth & Development","Piaget, Kohlberg & Vygotsky","Gardner Intelligence & Individual Differences","Inclusive Education & CWSN","CCE & Learning Theories","NEP 2020, NCF 2023 & RTE 2009"]},{"stage":"Paper I & II","subject":"Languages, EVS & Content","topics":["Unseen Prose/Poetry & Language Pedagogy","6 EVS Themes","NCERT 1–8 Mathematics & Science","History, Geography & Polity (SST)"]}]'::jsonb
from public.exam_categories c
where c.slug = 'teaching'
  and not exists (select 1 from public.exams e where e.slug = 'ctet');
update public.exams
set
  syllabus_json = case when syllabus_json is null or syllabus_json = '[]'::jsonb then '[{"stage":"Paper I & II","subject":"CDP & Pedagogy","topics":["Growth & Development","Piaget, Kohlberg & Vygotsky","Gardner Intelligence & Individual Differences","Inclusive Education & CWSN","CCE & Learning Theories","NEP 2020, NCF 2023 & RTE 2009"]},{"stage":"Paper I & II","subject":"Languages, EVS & Content","topics":["Unseen Prose/Poetry & Language Pedagogy","6 EVS Themes","NCERT 1–8 Mathematics & Science","History, Geography & Polity (SST)"]}]'::jsonb else syllabus_json end,
  stages_json = case when stages_json is null or stages_json = '[]'::jsonb then '["Paper I (1–5)","Paper II (6–8)"]'::jsonb else stages_json end,
  official_source_url = coalesce(nullif(official_source_url, ''), 'https://ctet.nic.in'),
  description = coalesce(nullif(description, ''), 'CBSE Central Teacher Eligibility Test for Classes 1–5 (Paper I) and 6–8 (Paper II) with no negative marking.')
where slug = 'ctet';

insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Child Development & Pedagogy (CDP)', 'cdp', 30, 30, 1
from public.exams e
where e.slug = 'ctet'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'cdp' or lower(s.name) = lower('Child Development & Pedagogy (CDP)'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Language I & II', 'language-i-ii', 60, 60, 2
from public.exams e
where e.slug = 'ctet'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'language-i-ii' or lower(s.name) = lower('Language I & II'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Mathematics & EVS (Paper I)', 'mathematics-evs-paper-i', 60, 60, 3
from public.exams e
where e.slug = 'ctet'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'mathematics-evs-paper-i' or lower(s.name) = lower('Mathematics & EVS (Paper I)'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Maths & Science / Social Studies (Paper II)', 'maths-science-social-studies-paper-ii', 60, 60, 4
from public.exams e
where e.slug = 'ctet'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'maths-science-social-studies-paper-ii' or lower(s.name) = lower('Maths & Science / Social Studies (Paper II)'))
  );

insert into public.exams (category_id, name, slug, description, is_active, official_source_url, stages_json, pattern_json, syllabus_json)
select c.id, 'UPTET Paper I & II', 'uptet', 'UPESSC State Teacher Eligibility Test with fixed Hindi Language I, no negative marking, and lifetime validity.', true, 'https://upessc.up.gov.in', '["Paper I (1–5)","Paper II (6–8)"]'::jsonb, '{"questions":150,"marks":150,"duration_minutes":150,"positive_marks":1,"negative_marks":0,"negative_label":"0 Negative","summary":"150 Qs · 150 Marks · 150 Min · +1 / No Negative"}'::jsonb, '[{"stage":"Paper I & II","subject":"UPTET Core","topics":["Child Psychology & Learning Theories","Hindi Grammar & Pedagogy","English / Sanskrit / Urdu","Mathematics & EVS (UP Geography/Polity)"]}]'::jsonb
from public.exam_categories c
where c.slug = 'teaching'
  and not exists (select 1 from public.exams e where e.slug = 'uptet');
update public.exams
set
  syllabus_json = case when syllabus_json is null or syllabus_json = '[]'::jsonb then '[{"stage":"Paper I & II","subject":"UPTET Core","topics":["Child Psychology & Learning Theories","Hindi Grammar & Pedagogy","English / Sanskrit / Urdu","Mathematics & EVS (UP Geography/Polity)"]}]'::jsonb else syllabus_json end,
  stages_json = case when stages_json is null or stages_json = '[]'::jsonb then '["Paper I (1–5)","Paper II (6–8)"]'::jsonb else stages_json end,
  official_source_url = coalesce(nullif(official_source_url, ''), 'https://upessc.up.gov.in'),
  description = coalesce(nullif(description, ''), 'UPESSC State Teacher Eligibility Test with fixed Hindi Language I, no negative marking, and lifetime validity.')
where slug = 'uptet';

insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Child Development & Pedagogy', 'cdp', 30, 30, 1
from public.exams e
where e.slug = 'uptet'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'cdp' or lower(s.name) = lower('Child Development & Pedagogy'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Hindi (Language I)', 'hindi-language-i', 30, 30, 2
from public.exams e
where e.slug = 'uptet'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'hindi-language-i' or lower(s.name) = lower('Hindi (Language I)'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'English / Urdu / Sanskrit (Lang II)', 'language-ii', 30, 30, 3
from public.exams e
where e.slug = 'uptet'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'language-ii' or lower(s.name) = lower('English / Urdu / Sanskrit (Lang II)'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Mathematics', 'mathematics', 30, 30, 4
from public.exams e
where e.slug = 'uptet'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'mathematics' or lower(s.name) = lower('Mathematics'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'EVS / Social Studies (UP Special)', 'evs-social-studies', 30, 30, 5
from public.exams e
where e.slug = 'uptet'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'evs-social-studies' or lower(s.name) = lower('EVS / Social Studies (UP Special)'))
  );

insert into public.exams (category_id, name, slug, description, is_active, official_source_url, stages_json, pattern_json, syllabus_json)
select c.id, 'UP Super TET', 'up-super-tet', 'Revised UPESSC 2026 Assistant Teacher selection exam (120 Qs / 360M / 100% written merit, verify final Advt.).', true, 'https://upessc.up.gov.in', '["Written Exam (120 Qs / 360M)"]'::jsonb, '{"questions":120,"marks":360,"duration_minutes":120,"positive_marks":3,"negative_marks":1,"negative_label":"-1","summary":"120 Qs · 360 Marks · 120 Min · +3 / -1 (verify Advt. 05/2026)"}'::jsonb, '[{"stage":"Written","subject":"Super TET 2026","topics":["Hindi, English & Sanskrit Grammar","GK, CA & UP Special","Class 10 Maths & Science","Teaching Methodology, Child Psychology & Life Skills","Logical Reasoning & IT"]}]'::jsonb
from public.exam_categories c
where c.slug = 'teaching'
  and not exists (select 1 from public.exams e where e.slug = 'up-super-tet');
update public.exams
set
  syllabus_json = case when syllabus_json is null or syllabus_json = '[]'::jsonb then '[{"stage":"Written","subject":"Super TET 2026","topics":["Hindi, English & Sanskrit Grammar","GK, CA & UP Special","Class 10 Maths & Science","Teaching Methodology, Child Psychology & Life Skills","Logical Reasoning & IT"]}]'::jsonb else syllabus_json end,
  stages_json = case when stages_json is null or stages_json = '[]'::jsonb then '["Written Exam (120 Qs / 360M)"]'::jsonb else stages_json end,
  official_source_url = coalesce(nullif(official_source_url, ''), 'https://upessc.up.gov.in'),
  description = coalesce(nullif(description, ''), 'Revised UPESSC 2026 Assistant Teacher selection exam (120 Qs / 360M / 100% written merit, verify final Advt.).')
where slug = 'up-super-tet';

insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Language (Hindi, English, Sanskrit)', 'languages', 30, 90, 1
from public.exams e
where e.slug = 'up-super-tet'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'languages' or lower(s.name) = lower('Language (Hindi, English, Sanskrit)'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'GK & Current Affairs', 'gk-current-affairs', 25, 75, 2
from public.exams e
where e.slug = 'up-super-tet'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'gk-current-affairs' or lower(s.name) = lower('GK & Current Affairs'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Mathematics', 'mathematics', 16, 48, 3
from public.exams e
where e.slug = 'up-super-tet'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'mathematics' or lower(s.name) = lower('Mathematics'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Science & EVS/SST', 'science-evs-sst', 16, 48, 4
from public.exams e
where e.slug = 'up-super-tet'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'science-evs-sst' or lower(s.name) = lower('Science & EVS/SST'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Teaching Methodology & Child Psych', 'teaching-methodology-cdp', 16, 48, 5
from public.exams e
where e.slug = 'up-super-tet'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'teaching-methodology-cdp' or lower(s.name) = lower('Teaching Methodology & Child Psych'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Life Skills, Reasoning & IT', 'life-skills-reasoning-it', 17, 51, 6
from public.exams e
where e.slug = 'up-super-tet'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'life-skills-reasoning-it' or lower(s.name) = lower('Life Skills, Reasoning & IT'))
  );

insert into public.exams (category_id, name, slug, description, is_active, official_source_url, stages_json, pattern_json, syllabus_json)
select c.id, 'KVS (PRT / TGT / PGT)', 'kvs', 'Revised 2026 two-tier Kendriya Vidyalaya Sangathan recruitment: Tier 1 screening (300M) + Tier 2 Subject (85%) + Interview (15%).', true, 'https://kvsangathan.nic.in', '["Tier 1 (OMR Screening)","Tier 2 (Obj + Desc)","Interview (15%)"]'::jsonb, '{"questions":100,"marks":300,"duration_minutes":120,"positive_marks":3,"negative_marks":1,"negative_label":"-1 (Tier 1)","summary":"Tier 1: 100 Qs / 300M (-1) | Tier 2: 60 Obj + 10 Desc (85% + 15% Int.)"}'::jsonb, '[{"stage":"Tier 1 & 2","subject":"KVS 2026 Revised","topics":["Reasoning, Numeric Ability & Computer Literacy","General Knowledge, English & MIL","Subject Objective & Descriptive Case Answers","Curriculum Design & Reflective Teaching"]}]'::jsonb
from public.exam_categories c
where c.slug = 'teaching'
  and not exists (select 1 from public.exams e where e.slug = 'kvs');
update public.exams
set
  syllabus_json = case when syllabus_json is null or syllabus_json = '[]'::jsonb then '[{"stage":"Tier 1 & 2","subject":"KVS 2026 Revised","topics":["Reasoning, Numeric Ability & Computer Literacy","General Knowledge, English & MIL","Subject Objective & Descriptive Case Answers","Curriculum Design & Reflective Teaching"]}]'::jsonb else syllabus_json end,
  stages_json = case when stages_json is null or stages_json = '[]'::jsonb then '["Tier 1 (OMR Screening)","Tier 2 (Obj + Desc)","Interview (15%)"]'::jsonb else stages_json end,
  official_source_url = coalesce(nullif(official_source_url, ''), 'https://kvsangathan.nic.in'),
  description = coalesce(nullif(description, ''), 'Revised 2026 two-tier Kendriya Vidyalaya Sangathan recruitment: Tier 1 screening (300M) + Tier 2 Subject (85%) + Interview (15%).')
where slug = 'kvs';

insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General Reasoning & Numeric Ability', 'reasoning-numeric-ability', 40, 120, 1
from public.exams e
where e.slug = 'kvs'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'reasoning-numeric-ability' or lower(s.name) = lower('General Reasoning & Numeric Ability'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Basic Computer Literacy', 'computer-literacy', 20, 60, 2
from public.exams e
where e.slug = 'kvs'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'computer-literacy' or lower(s.name) = lower('Basic Computer Literacy'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General Knowledge', 'general-knowledge', 20, 60, 3
from public.exams e
where e.slug = 'kvs'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'general-knowledge' or lower(s.name) = lower('General Knowledge'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'English & MIL', 'english-mil', 20, 60, 4
from public.exams e
where e.slug = 'kvs'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'english-mil' or lower(s.name) = lower('English & MIL'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Subject Knowledge (Tier 2)', 'subject-knowledge', 70, 100, 5
from public.exams e
where e.slug = 'kvs'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'subject-knowledge' or lower(s.name) = lower('Subject Knowledge (Tier 2)'))
  );

insert into public.exams (category_id, name, slug, description, is_active, official_source_url, stages_json, pattern_json, syllabus_json)
select c.id, 'BPSC TRE 4.0', 'bpsc-tre', 'Bihar Teacher Recruitment (Classes 1–12) 5-option OMR exam with -1/3 penalty (including unmarked blanks without Option E).', true, 'https://www.bpsc.bih.nic.in', '["Single OMR Paper (150 Qs)"]'::jsonb, '{"questions":150,"marks":150,"duration_minutes":150,"positive_marks":1,"negative_marks":0.33,"negative_label":"-1/3 (5 Opt.)","summary":"150 Qs (30 Lang Qual. + 40 GS + 80 Subj) · 150M · 5 Options · -1/3"}'::jsonb, '[{"stage":"OMR","subject":"BPSC TRE 4.0","topics":["Qualifying English + Hindi/Urdu/Bangla (30%)","GS, Maths, Reasoning, Science & Bihar Special","NCERT + Exemplar Depth Concerned Subject (Classes 1–12)"]}]'::jsonb
from public.exam_categories c
where c.slug = 'teaching'
  and not exists (select 1 from public.exams e where e.slug = 'bpsc-tre');
update public.exams
set
  syllabus_json = case when syllabus_json is null or syllabus_json = '[]'::jsonb then '[{"stage":"OMR","subject":"BPSC TRE 4.0","topics":["Qualifying English + Hindi/Urdu/Bangla (30%)","GS, Maths, Reasoning, Science & Bihar Special","NCERT + Exemplar Depth Concerned Subject (Classes 1–12)"]}]'::jsonb else syllabus_json end,
  stages_json = case when stages_json is null or stages_json = '[]'::jsonb then '["Single OMR Paper (150 Qs)"]'::jsonb else stages_json end,
  official_source_url = coalesce(nullif(official_source_url, ''), 'https://www.bpsc.bih.nic.in'),
  description = coalesce(nullif(description, ''), 'Bihar Teacher Recruitment (Classes 1–12) 5-option OMR exam with -1/3 penalty (including unmarked blanks without Option E).')
where slug = 'bpsc-tre';

insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Part I: Language (Qualifying)', 'language-qualifying', 30, 30, 1
from public.exams e
where e.slug = 'bpsc-tre'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'language-qualifying' or lower(s.name) = lower('Part I: Language (Qualifying)'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Part II: General Studies', 'general-studies', 40, 40, 2
from public.exams e
where e.slug = 'bpsc-tre'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'general-studies' or lower(s.name) = lower('Part II: General Studies'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Part III: Concerned Subject', 'concerned-subject', 80, 80, 3
from public.exams e
where e.slug = 'bpsc-tre'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'concerned-subject' or lower(s.name) = lower('Part III: Concerned Subject'))
  );

-- Category: Defence (defence)
insert into public.exam_categories (name, slug, display_order)
select 'Defence', 'defence', 7
where not exists (select 1 from public.exam_categories where slug = 'defence');

insert into public.exams (category_id, name, slug, description, is_active, official_source_url, stages_json, pattern_json, syllabus_json)
select c.id, 'UPSC CDS', 'upsc-cds', 'Combined Defence Services (IMA, INA, AFA & OTA) offline OMR exam with 20% minimum per paper followed by 5-day SSB.', true, 'https://upsc.gov.in', '["Written Exam (OMR)","SSB Interview (5 Days)","Medical"]'::jsonb, '{"questions":340,"marks":300,"duration_minutes":360,"positive_marks":1,"negative_marks":0.33,"negative_label":"-1/3","summary":"IMA/INA/AFA: Eng+GK+Math (300M) | OTA: Eng+GK (200M) · 20% min/paper · -1/3"}'::jsonb, '[{"stage":"Written","subject":"English, GK & Elementary Maths","topics":["RC, Ordering (PQRS), Spotting Errors & Parts of Speech","History, Geography, Polity, Economy, Science & Defence CA","Number System, Arithmetic, Algebra, Geometry, Mensuration 2D/3D, Trig & Stats"]}]'::jsonb
from public.exam_categories c
where c.slug = 'defence'
  and not exists (select 1 from public.exams e where e.slug = 'upsc-cds');
update public.exams
set
  syllabus_json = case when syllabus_json is null or syllabus_json = '[]'::jsonb then '[{"stage":"Written","subject":"English, GK & Elementary Maths","topics":["RC, Ordering (PQRS), Spotting Errors & Parts of Speech","History, Geography, Polity, Economy, Science & Defence CA","Number System, Arithmetic, Algebra, Geometry, Mensuration 2D/3D, Trig & Stats"]}]'::jsonb else syllabus_json end,
  stages_json = case when stages_json is null or stages_json = '[]'::jsonb then '["Written Exam (OMR)","SSB Interview (5 Days)","Medical"]'::jsonb else stages_json end,
  official_source_url = coalesce(nullif(official_source_url, ''), 'https://upsc.gov.in'),
  description = coalesce(nullif(description, ''), 'Combined Defence Services (IMA, INA, AFA & OTA) offline OMR exam with 20% minimum per paper followed by 5-day SSB.')
where slug = 'upsc-cds';

insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'English', 'english', 120, 100, 1
from public.exams e
where e.slug = 'upsc-cds'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'english' or lower(s.name) = lower('English'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General Knowledge', 'general-knowledge', 120, 100, 2
from public.exams e
where e.slug = 'upsc-cds'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'general-knowledge' or lower(s.name) = lower('General Knowledge'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Elementary Mathematics', 'elementary-mathematics', 100, 100, 3
from public.exams e
where e.slug = 'upsc-cds'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'elementary-mathematics' or lower(s.name) = lower('Elementary Mathematics'))
  );

insert into public.exams (category_id, name, slug, description, is_active, official_source_url, stages_json, pattern_json, syllabus_json)
select c.id, 'UPSC NDA & NA', 'upsc-nda', '10+2 Officer entry into Army, Navy, and Air Force wings: Maths (300M) + GAT (600M) + SSB (900M).', true, 'https://upsc.gov.in', '["Paper I Maths (300M)","Paper II GAT (600M)","SSB (900M)"]'::jsonb, '{"questions":270,"marks":900,"duration_minutes":300,"positive_marks":2.5,"negative_marks":0.83,"negative_label":"-1/3","summary":"Maths: 120 Qs/300M (-0.83) | GAT: 150 Qs/600M (-1.33) | SSB: 900M"}'::jsonb, '[{"stage":"Paper I","subject":"Mathematics (11–12)","topics":["Sets, Complex Numbers, Quadratics, P&C, Binomial","Matrices & Determinants","Trigonometry & Inverse Trig","2D/3D Analytical Geometry & Vectors","Calculus & Differential Equations","Statistics & Probability"]},{"stage":"Paper II","subject":"GAT (English & GK)","topics":["Grammar, Vocab, Cohesion & RC","Physics (100M), Chemistry (60M), Bio (40M)","History (80M), Geography (80M) & Current Events (40M)"]}]'::jsonb
from public.exam_categories c
where c.slug = 'defence'
  and not exists (select 1 from public.exams e where e.slug = 'upsc-nda');
update public.exams
set
  syllabus_json = case when syllabus_json is null or syllabus_json = '[]'::jsonb then '[{"stage":"Paper I","subject":"Mathematics (11–12)","topics":["Sets, Complex Numbers, Quadratics, P&C, Binomial","Matrices & Determinants","Trigonometry & Inverse Trig","2D/3D Analytical Geometry & Vectors","Calculus & Differential Equations","Statistics & Probability"]},{"stage":"Paper II","subject":"GAT (English & GK)","topics":["Grammar, Vocab, Cohesion & RC","Physics (100M), Chemistry (60M), Bio (40M)","History (80M), Geography (80M) & Current Events (40M)"]}]'::jsonb else syllabus_json end,
  stages_json = case when stages_json is null or stages_json = '[]'::jsonb then '["Paper I Maths (300M)","Paper II GAT (600M)","SSB (900M)"]'::jsonb else stages_json end,
  official_source_url = coalesce(nullif(official_source_url, ''), 'https://upsc.gov.in'),
  description = coalesce(nullif(description, ''), '10+2 Officer entry into Army, Navy, and Air Force wings: Maths (300M) + GAT (600M) + SSB (900M).')
where slug = 'upsc-nda';

insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Mathematics (Paper I)', 'mathematics', 120, 300, 1
from public.exams e
where e.slug = 'upsc-nda'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'mathematics' or lower(s.name) = lower('Mathematics (Paper I)'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'English (GAT Part A)', 'english-gat', 50, 200, 2
from public.exams e
where e.slug = 'upsc-nda'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'english-gat' or lower(s.name) = lower('English (GAT Part A)'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General Knowledge (GAT Part B)', 'general-knowledge-gat', 100, 400, 3
from public.exams e
where e.slug = 'upsc-nda'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'general-knowledge-gat' or lower(s.name) = lower('General Knowledge (GAT Part B)'))
  );

insert into public.exams (category_id, name, slug, description, is_active, official_source_url, stages_json, pattern_json, syllabus_json)
select c.id, 'AFCAT', 'afcat', 'Indian Air Force CBT for Flying & Ground Duty branches followed by 5-day AFSB.', true, 'https://afcat.cdac.in', '["Online CBT (300M)","5-Day AFSB","Medical"]'::jsonb, '{"questions":100,"marks":300,"duration_minutes":120,"positive_marks":3,"negative_marks":1,"negative_label":"-1","summary":"100 Qs · 300 Marks · 120 Min · +3 / -1 Negative"}'::jsonb, '[{"stage":"CBT","subject":"AFCAT Core","topics":["RC, Error Spotting, Cloze & Idioms","TSD, Time & Work, SI/CI & Profit/Loss","Spatial Ability, Dot Situation, Venn & 3D Rotations","Defence Exercises, Missiles, Sports & 12-Month CA"]}]'::jsonb
from public.exam_categories c
where c.slug = 'defence'
  and not exists (select 1 from public.exams e where e.slug = 'afcat');
update public.exams
set
  syllabus_json = case when syllabus_json is null or syllabus_json = '[]'::jsonb then '[{"stage":"CBT","subject":"AFCAT Core","topics":["RC, Error Spotting, Cloze & Idioms","TSD, Time & Work, SI/CI & Profit/Loss","Spatial Ability, Dot Situation, Venn & 3D Rotations","Defence Exercises, Missiles, Sports & 12-Month CA"]}]'::jsonb else syllabus_json end,
  stages_json = case when stages_json is null or stages_json = '[]'::jsonb then '["Online CBT (300M)","5-Day AFSB","Medical"]'::jsonb else stages_json end,
  official_source_url = coalesce(nullif(official_source_url, ''), 'https://afcat.cdac.in'),
  description = coalesce(nullif(description, ''), 'Indian Air Force CBT for Flying & Ground Duty branches followed by 5-day AFSB.')
where slug = 'afcat';

insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Verbal Ability in English', 'verbal-ability-english', 25, 75, 1
from public.exams e
where e.slug = 'afcat'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'verbal-ability-english' or lower(s.name) = lower('Verbal Ability in English'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Numerical Ability', 'numerical-ability', 20, 60, 2
from public.exams e
where e.slug = 'afcat'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'numerical-ability' or lower(s.name) = lower('Numerical Ability'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Reasoning & Military Aptitude', 'reasoning-military-aptitude', 30, 90, 3
from public.exams e
where e.slug = 'afcat'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'reasoning-military-aptitude' or lower(s.name) = lower('Reasoning & Military Aptitude'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General Awareness', 'general-awareness', 25, 75, 4
from public.exams e
where e.slug = 'afcat'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'general-awareness' or lower(s.name) = lower('General Awareness'))
  );

insert into public.exams (category_id, name, slug, description, is_active, official_source_url, stages_json, pattern_json, syllabus_json)
select c.id, 'UPSC CAPF (Assistant Commandant)', 'upsc-capf-ac', 'Group A Officer entry for BSF, CRPF, CISF, ITBP & SSB: Paper I Objective + Paper II Descriptive + PET/PST + Interview.', true, 'https://upsc.gov.in', '["Paper I (Obj.)","Paper II (Desc.)","PET / PST & Interview"]'::jsonb, '{"questions":125,"marks":250,"duration_minutes":120,"positive_marks":2,"negative_marks":0.66,"negative_label":"-1/3","summary":"P1: 125 Qs / 250M (-0.66) | P2: 200M Desc. | Interview: 150M = 600M"}'::jsonb, '[{"stage":"Paper I & II","subject":"CAPF AC","topics":["Reasoning, Quant, DI, Science & IT/Biotech","Polity, Economy, History, Geo & Security Issues","Essays (EN/HI), Counter-Arguments, Report & Precis Writing"]}]'::jsonb
from public.exam_categories c
where c.slug = 'defence'
  and not exists (select 1 from public.exams e where e.slug = 'upsc-capf-ac');
update public.exams
set
  syllabus_json = case when syllabus_json is null or syllabus_json = '[]'::jsonb then '[{"stage":"Paper I & II","subject":"CAPF AC","topics":["Reasoning, Quant, DI, Science & IT/Biotech","Polity, Economy, History, Geo & Security Issues","Essays (EN/HI), Counter-Arguments, Report & Precis Writing"]}]'::jsonb else syllabus_json end,
  stages_json = case when stages_json is null or stages_json = '[]'::jsonb then '["Paper I (Obj.)","Paper II (Desc.)","PET / PST & Interview"]'::jsonb else stages_json end,
  official_source_url = coalesce(nullif(official_source_url, ''), 'https://upsc.gov.in'),
  description = coalesce(nullif(description, ''), 'Group A Officer entry for BSF, CRPF, CISF, ITBP & SSB: Paper I Objective + Paper II Descriptive + PET/PST + Interview.')
where slug = 'upsc-capf-ac';

insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General Ability & Intelligence (P1)', 'general-ability-intelligence', 125, 250, 1
from public.exams e
where e.slug = 'upsc-capf-ac'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'general-ability-intelligence' or lower(s.name) = lower('General Ability & Intelligence (P1)'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'GS, Essay & Comprehension (P2)', 'gs-essay-comprehension', 6, 200, 2
from public.exams e
where e.slug = 'upsc-capf-ac'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'gs-essay-comprehension' or lower(s.name) = lower('GS, Essay & Comprehension (P2)'))
  );

insert into public.exams (category_id, name, slug, description, is_active, official_source_url, stages_json, pattern_json, syllabus_json)
select c.id, 'Agniveer Army GD', 'agniveer-army-gd', '10th-level Indian Army Agniveer General Duty online CEE followed by Rally PFT and Medical.', true, 'https://joinindianarmy.nic.in', '["Online CEE (50 Qs)","Rally PFT","Medical"]'::jsonb, '{"questions":50,"marks":100,"duration_minutes":60,"positive_marks":2,"negative_marks":0.5,"negative_label":"-0.50*","summary":"50 Qs · 100 Marks · 60 Min · +2 / -0.50 (verify rally notice)"}'::jsonb, '[{"stage":"CEE","subject":"Army GD","topics":["Static GK, Awards, Battles & Defence","Everyday Physics, Chemistry & Human Body","Class 8–10 Arithmetic & Mensuration","Series, Coding & Blood Relations"]}]'::jsonb
from public.exam_categories c
where c.slug = 'defence'
  and not exists (select 1 from public.exams e where e.slug = 'agniveer-army-gd');
update public.exams
set
  syllabus_json = case when syllabus_json is null or syllabus_json = '[]'::jsonb then '[{"stage":"CEE","subject":"Army GD","topics":["Static GK, Awards, Battles & Defence","Everyday Physics, Chemistry & Human Body","Class 8–10 Arithmetic & Mensuration","Series, Coding & Blood Relations"]}]'::jsonb else syllabus_json end,
  stages_json = case when stages_json is null or stages_json = '[]'::jsonb then '["Online CEE (50 Qs)","Rally PFT","Medical"]'::jsonb else stages_json end,
  official_source_url = coalesce(nullif(official_source_url, ''), 'https://joinindianarmy.nic.in'),
  description = coalesce(nullif(description, ''), '10th-level Indian Army Agniveer General Duty online CEE followed by Rally PFT and Medical.')
where slug = 'agniveer-army-gd';

insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General Knowledge', 'general-knowledge', 15, 30, 1
from public.exams e
where e.slug = 'agniveer-army-gd'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'general-knowledge' or lower(s.name) = lower('General Knowledge'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General Science', 'general-science', 15, 30, 2
from public.exams e
where e.slug = 'agniveer-army-gd'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'general-science' or lower(s.name) = lower('General Science'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Mathematics', 'mathematics', 15, 30, 3
from public.exams e
where e.slug = 'agniveer-army-gd'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'mathematics' or lower(s.name) = lower('Mathematics'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Logical Reasoning', 'logical-reasoning', 5, 10, 4
from public.exams e
where e.slug = 'agniveer-army-gd'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'logical-reasoning' or lower(s.name) = lower('Logical Reasoning'))
  );

insert into public.exams (category_id, name, slug, description, is_active, official_source_url, stages_json, pattern_json, syllabus_json)
select c.id, 'Agniveer Army Technical', 'agniveer-army-tech', '12th PCM Indian Army Agniveer Technical online CEE (200M) plus Rally PFT and Medical.', true, 'https://joinindianarmy.nic.in', '["Online CEE (50 Qs)","Rally PFT","Medical"]'::jsonb, '{"questions":50,"marks":200,"duration_minutes":60,"positive_marks":4,"negative_marks":1,"negative_label":"-1","summary":"50 Qs · 200 Marks · 60 Min · +4 / -1"}'::jsonb, '[{"stage":"CEE","subject":"Army Technical","topics":["Class 11–12 Physics & Chemistry","Algebra, Trigonometry & Arithmetic","Static GK & Defence Awareness"]}]'::jsonb
from public.exam_categories c
where c.slug = 'defence'
  and not exists (select 1 from public.exams e where e.slug = 'agniveer-army-tech');
update public.exams
set
  syllabus_json = case when syllabus_json is null or syllabus_json = '[]'::jsonb then '[{"stage":"CEE","subject":"Army Technical","topics":["Class 11–12 Physics & Chemistry","Algebra, Trigonometry & Arithmetic","Static GK & Defence Awareness"]}]'::jsonb else syllabus_json end,
  stages_json = case when stages_json is null or stages_json = '[]'::jsonb then '["Online CEE (50 Qs)","Rally PFT","Medical"]'::jsonb else stages_json end,
  official_source_url = coalesce(nullif(official_source_url, ''), 'https://joinindianarmy.nic.in'),
  description = coalesce(nullif(description, ''), '12th PCM Indian Army Agniveer Technical online CEE (200M) plus Rally PFT and Medical.')
where slug = 'agniveer-army-tech';

insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General Knowledge', 'general-knowledge', 10, 40, 1
from public.exams e
where e.slug = 'agniveer-army-tech'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'general-knowledge' or lower(s.name) = lower('General Knowledge'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Mathematics', 'mathematics', 15, 60, 2
from public.exams e
where e.slug = 'agniveer-army-tech'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'mathematics' or lower(s.name) = lower('Mathematics'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Physics', 'physics', 15, 60, 3
from public.exams e
where e.slug = 'agniveer-army-tech'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'physics' or lower(s.name) = lower('Physics'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Chemistry', 'chemistry', 10, 40, 4
from public.exams e
where e.slug = 'agniveer-army-tech'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'chemistry' or lower(s.name) = lower('Chemistry'))
  );

insert into public.exams (category_id, name, slug, description, is_active, official_source_url, stages_json, pattern_json, syllabus_json)
select c.id, 'Agniveer Army Clerk / SKT', 'agniveer-army-clerk', '12th-level Agniveer Clerk/SKT online CEE featuring high-weightage English plus Computer Science.', true, 'https://joinindianarmy.nic.in', '["Online CEE (50 Qs)","Rally PFT","Medical"]'::jsonb, '{"questions":50,"marks":200,"duration_minutes":60,"positive_marks":4,"negative_marks":1,"negative_label":"-1","summary":"50 Qs · 200 Marks · 60 Min · +4 / -1"}'::jsonb, '[{"stage":"CEE","subject":"Army Clerk / SKT","topics":["Grammar, Comprehension, Vocab & Usage","Arithmetic & Mensuration","Computer Basics, OS & MS Office","GK & Everyday Science"]}]'::jsonb
from public.exam_categories c
where c.slug = 'defence'
  and not exists (select 1 from public.exams e where e.slug = 'agniveer-army-clerk');
update public.exams
set
  syllabus_json = case when syllabus_json is null or syllabus_json = '[]'::jsonb then '[{"stage":"CEE","subject":"Army Clerk / SKT","topics":["Grammar, Comprehension, Vocab & Usage","Arithmetic & Mensuration","Computer Basics, OS & MS Office","GK & Everyday Science"]}]'::jsonb else syllabus_json end,
  stages_json = case when stages_json is null or stages_json = '[]'::jsonb then '["Online CEE (50 Qs)","Rally PFT","Medical"]'::jsonb else stages_json end,
  official_source_url = coalesce(nullif(official_source_url, ''), 'https://joinindianarmy.nic.in'),
  description = coalesce(nullif(description, ''), '12th-level Agniveer Clerk/SKT online CEE featuring high-weightage English plus Computer Science.')
where slug = 'agniveer-army-clerk';

insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'GK & General Science', 'gk-general-science', 10, 40, 1
from public.exams e
where e.slug = 'agniveer-army-clerk'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'gk-general-science' or lower(s.name) = lower('GK & General Science'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Mathematics', 'mathematics', 10, 40, 2
from public.exams e
where e.slug = 'agniveer-army-clerk'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'mathematics' or lower(s.name) = lower('Mathematics'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Computer Science', 'computer-science', 5, 20, 3
from public.exams e
where e.slug = 'agniveer-army-clerk'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'computer-science' or lower(s.name) = lower('Computer Science'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General English', 'general-english', 25, 100, 4
from public.exams e
where e.slug = 'agniveer-army-clerk'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'general-english' or lower(s.name) = lower('General English'))
  );

insert into public.exams (category_id, name, slug, description, is_active, official_source_url, stages_json, pattern_json, syllabus_json)
select c.id, 'Agniveer Navy SSR / MR', 'agniveer-navy-ssr-mr', 'Indian Navy Agniveer SSR (12th PCM) and MR (10th) objective CBT followed by PFT and Medical.', true, 'https://agniveernavy.cdac.in', '["CBT (100 Qs)","PFT","Medical"]'::jsonb, '{"questions":100,"marks":100,"duration_minutes":60,"positive_marks":1,"negative_marks":0.25,"negative_label":"-0.25","summary":"100 Qs · 100 Marks · 60 Min · +1 / -0.25"}'::jsonb, '[{"stage":"CBT","subject":"Navy SSR / MR","topics":["Class 11–12 Physics & Maths (SSR)","10th Science & Arithmetic (MR)","English Grammar & RC","Naval Awareness, Static GK & CA"]}]'::jsonb
from public.exam_categories c
where c.slug = 'defence'
  and not exists (select 1 from public.exams e where e.slug = 'agniveer-navy-ssr-mr');
update public.exams
set
  syllabus_json = case when syllabus_json is null or syllabus_json = '[]'::jsonb then '[{"stage":"CBT","subject":"Navy SSR / MR","topics":["Class 11–12 Physics & Maths (SSR)","10th Science & Arithmetic (MR)","English Grammar & RC","Naval Awareness, Static GK & CA"]}]'::jsonb else syllabus_json end,
  stages_json = case when stages_json is null or stages_json = '[]'::jsonb then '["CBT (100 Qs)","PFT","Medical"]'::jsonb else stages_json end,
  official_source_url = coalesce(nullif(official_source_url, ''), 'https://agniveernavy.cdac.in'),
  description = coalesce(nullif(description, ''), 'Indian Navy Agniveer SSR (12th PCM) and MR (10th) objective CBT followed by PFT and Medical.')
where slug = 'agniveer-navy-ssr-mr';

insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'English', 'english', 25, 25, 1
from public.exams e
where e.slug = 'agniveer-navy-ssr-mr'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'english' or lower(s.name) = lower('English'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Science', 'science', 25, 25, 2
from public.exams e
where e.slug = 'agniveer-navy-ssr-mr'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'science' or lower(s.name) = lower('Science'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Mathematics', 'mathematics', 25, 25, 3
from public.exams e
where e.slug = 'agniveer-navy-ssr-mr'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'mathematics' or lower(s.name) = lower('Mathematics'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General Awareness', 'general-awareness', 25, 25, 4
from public.exams e
where e.slug = 'agniveer-navy-ssr-mr'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'general-awareness' or lower(s.name) = lower('General Awareness'))
  );

insert into public.exams (category_id, name, slug, description, is_active, official_source_url, stages_json, pattern_json, syllabus_json)
select c.id, 'Agniveer Vayu (IAF X / Y)', 'agniveer-vayu', 'Indian Air Force Agniveer Vayu Science (X: 70 Qs) and Non-Science (Y: 50 Qs) online CBT plus Adaptability & PFT.', true, 'https://agnipathvayu.cdac.in', '["Online CBT","PFT","Adaptability Test I & II"]'::jsonb, '{"questions":70,"marks":70,"duration_minutes":60,"positive_marks":1,"negative_marks":0.25,"negative_label":"-0.25","summary":"X: 70 Qs/60m | Y: 50 Qs/45m | X+Y: 85 Qs/85m · -0.25"}'::jsonb, '[{"stage":"CBT","subject":"Vayu X & Y","topics":["English Grammar, Vocab & RC","Class 11–12 Physics & Calculus/Vectors (Group X)","Reasoning, Arithmetic & GA (RAGA - Group Y)"]}]'::jsonb
from public.exam_categories c
where c.slug = 'defence'
  and not exists (select 1 from public.exams e where e.slug = 'agniveer-vayu');
update public.exams
set
  syllabus_json = case when syllabus_json is null or syllabus_json = '[]'::jsonb then '[{"stage":"CBT","subject":"Vayu X & Y","topics":["English Grammar, Vocab & RC","Class 11–12 Physics & Calculus/Vectors (Group X)","Reasoning, Arithmetic & GA (RAGA - Group Y)"]}]'::jsonb else syllabus_json end,
  stages_json = case when stages_json is null or stages_json = '[]'::jsonb then '["Online CBT","PFT","Adaptability Test I & II"]'::jsonb else stages_json end,
  official_source_url = coalesce(nullif(official_source_url, ''), 'https://agnipathvayu.cdac.in'),
  description = coalesce(nullif(description, ''), 'Indian Air Force Agniveer Vayu Science (X: 70 Qs) and Non-Science (Y: 50 Qs) online CBT plus Adaptability & PFT.')
where slug = 'agniveer-vayu';

insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'English', 'english', 20, 20, 1
from public.exams e
where e.slug = 'agniveer-vayu'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'english' or lower(s.name) = lower('English'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Physics (Group X)', 'physics', 25, 25, 2
from public.exams e
where e.slug = 'agniveer-vayu'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'physics' or lower(s.name) = lower('Physics (Group X)'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Mathematics (Group X)', 'mathematics', 25, 25, 3
from public.exams e
where e.slug = 'agniveer-vayu'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'mathematics' or lower(s.name) = lower('Mathematics (Group X)'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'RAGA (Group Y)', 'raga', 30, 30, 4
from public.exams e
where e.slug = 'agniveer-vayu'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'raga' or lower(s.name) = lower('RAGA (Group Y)'))
  );

insert into public.exams (category_id, name, slug, description, is_active, official_source_url, stages_json, pattern_json, syllabus_json)
select c.id, 'Indian Coast Guard Navik (CGEPT)', 'coast-guard-navik', 'Stage I CBT for Navik GD, DB, and Yantrik with ZERO negative marking followed by continuous PFT & Medical.', true, 'https://joinindiancoastguard.cdac.in', '["Stage I CBT (0 Neg.)","Stage II PFT & Adaptability","Medical"]'::jsonb, '{"questions":100,"marks":100,"duration_minutes":60,"positive_marks":1,"negative_marks":0,"negative_label":"No Negative","summary":"100 Qs · 100 Marks · 60 Min · Zero Negative Marking"}'::jsonb, '[{"stage":"Stage I","subject":"CGEPT","topics":["Arithmetic & 10+2 Physics/Maths (GD)","English Grammar & Vocab","Reasoning, Static GK & Science"]}]'::jsonb
from public.exam_categories c
where c.slug = 'defence'
  and not exists (select 1 from public.exams e where e.slug = 'coast-guard-navik');
update public.exams
set
  syllabus_json = case when syllabus_json is null or syllabus_json = '[]'::jsonb then '[{"stage":"Stage I","subject":"CGEPT","topics":["Arithmetic & 10+2 Physics/Maths (GD)","English Grammar & Vocab","Reasoning, Static GK & Science"]}]'::jsonb else syllabus_json end,
  stages_json = case when stages_json is null or stages_json = '[]'::jsonb then '["Stage I CBT (0 Neg.)","Stage II PFT & Adaptability","Medical"]'::jsonb else stages_json end,
  official_source_url = coalesce(nullif(official_source_url, ''), 'https://joinindiancoastguard.cdac.in'),
  description = coalesce(nullif(description, ''), 'Stage I CBT for Navik GD, DB, and Yantrik with ZERO negative marking followed by continuous PFT & Medical.')
where slug = 'coast-guard-navik';

insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Mathematics', 'mathematics', 20, 20, 1
from public.exams e
where e.slug = 'coast-guard-navik'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'mathematics' or lower(s.name) = lower('Mathematics'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Science', 'science', 10, 10, 2
from public.exams e
where e.slug = 'coast-guard-navik'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'science' or lower(s.name) = lower('Science'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'English', 'english', 15, 15, 3
from public.exams e
where e.slug = 'coast-guard-navik'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'english' or lower(s.name) = lower('English'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Reasoning', 'reasoning', 10, 10, 4
from public.exams e
where e.slug = 'coast-guard-navik'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'reasoning' or lower(s.name) = lower('Reasoning'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General Knowledge', 'general-knowledge', 5, 5, 5
from public.exams e
where e.slug = 'coast-guard-navik'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'general-knowledge' or lower(s.name) = lower('General Knowledge'))
  );

-- Category: Engineering & Medical (engineering-medical)
insert into public.exam_categories (name, slug, display_order)
select 'Engineering & Medical', 'engineering-medical', 8
where not exists (select 1 from public.exam_categories where slug = 'engineering-medical');

insert into public.exams (category_id, name, slug, description, is_active, official_source_url, stages_json, pattern_json, syllabus_json)
select c.id, 'JEE Main', 'jee-main', 'NTA Paper 1 (B.E./B.Tech) gateway to NITs, IIITs, GFTIs, and JEE Advanced across Jan & Apr CBT sessions.', true, 'https://jeemain.nta.nic.in', '["Session 1 (Jan)","Session 2 (Apr)"]'::jsonb, '{"questions":75,"marks":300,"duration_minutes":180,"positive_marks":4,"negative_marks":1,"negative_label":"-1","summary":"75 Qs (25 Phy + 25 Chem + 25 Math) · 300M · 180m · +4 / -1"}'::jsonb, '[{"stage":"Paper 1","subject":"Physics","topics":["Mechanics & Rotational Motion","Electrostatics, Current & Magnetism","EMI, AC & Optics","Modern Physics, Semiconductors & Experimental Skills"]},{"stage":"Paper 1","subject":"Chemistry","topics":["Physical: Mole, Thermo, Equilibrium, Kinetics, Electrochemistry","Inorganic: Periodicity, Bonding, d/f-Block & Coordination","Organic: GOC, Hydrocarbons, Carbonyls, Amines & Biomolecules"]},{"stage":"Paper 1","subject":"Mathematics","topics":["Algebra, Matrices, Binomial & P&C","Calculus & Differential Equations","Coordinate Geometry, Vectors & 3D","Probability & Statistics"]}]'::jsonb
from public.exam_categories c
where c.slug = 'engineering-medical'
  and not exists (select 1 from public.exams e where e.slug = 'jee-main');
update public.exams
set
  syllabus_json = case when syllabus_json is null or syllabus_json = '[]'::jsonb then '[{"stage":"Paper 1","subject":"Physics","topics":["Mechanics & Rotational Motion","Electrostatics, Current & Magnetism","EMI, AC & Optics","Modern Physics, Semiconductors & Experimental Skills"]},{"stage":"Paper 1","subject":"Chemistry","topics":["Physical: Mole, Thermo, Equilibrium, Kinetics, Electrochemistry","Inorganic: Periodicity, Bonding, d/f-Block & Coordination","Organic: GOC, Hydrocarbons, Carbonyls, Amines & Biomolecules"]},{"stage":"Paper 1","subject":"Mathematics","topics":["Algebra, Matrices, Binomial & P&C","Calculus & Differential Equations","Coordinate Geometry, Vectors & 3D","Probability & Statistics"]}]'::jsonb else syllabus_json end,
  stages_json = case when stages_json is null or stages_json = '[]'::jsonb then '["Session 1 (Jan)","Session 2 (Apr)"]'::jsonb else stages_json end,
  official_source_url = coalesce(nullif(official_source_url, ''), 'https://jeemain.nta.nic.in'),
  description = coalesce(nullif(description, ''), 'NTA Paper 1 (B.E./B.Tech) gateway to NITs, IIITs, GFTIs, and JEE Advanced across Jan & Apr CBT sessions.')
where slug = 'jee-main';

insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Physics', 'physics', 25, 100, 1
from public.exams e
where e.slug = 'jee-main'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'physics' or lower(s.name) = lower('Physics'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Chemistry', 'chemistry', 25, 100, 2
from public.exams e
where e.slug = 'jee-main'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'chemistry' or lower(s.name) = lower('Chemistry'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Mathematics', 'mathematics', 25, 100, 3
from public.exams e
where e.slug = 'jee-main'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'mathematics' or lower(s.name) = lower('Mathematics'))
  );

insert into public.exams (category_id, name, slug, description, is_active, official_source_url, stages_json, pattern_json, syllabus_json)
select c.id, 'JEE Advanced', 'jee-advanced', 'IIT entrance with two compulsory 3-hour papers featuring single-correct, multi-correct (partial credit), and NAT questions.', true, 'https://jeeadv.ac.in', '["Paper 1 (180M)","Paper 2 (180M)"]'::jsonb, '{"questions":108,"marks":360,"duration_minutes":360,"positive_marks":4,"negative_marks":2,"negative_label":"Multi-Tier","summary":"P1 + P2: 360M · 6 hrs · Single (+3/-1), Multi (+4 partial), NAT (0 Neg.)"}'::jsonb, '[{"stage":"Paper 1 & 2","subject":"PCM Advanced","topics":["Multi-Concept Calculus-Based Physics","Stereochemistry, Multi-Step Synthesis & Quantum Chemistry","Olympiad-Style Blended Calculus, Algebra & 3D Geometry"]}]'::jsonb
from public.exam_categories c
where c.slug = 'engineering-medical'
  and not exists (select 1 from public.exams e where e.slug = 'jee-advanced');
update public.exams
set
  syllabus_json = case when syllabus_json is null or syllabus_json = '[]'::jsonb then '[{"stage":"Paper 1 & 2","subject":"PCM Advanced","topics":["Multi-Concept Calculus-Based Physics","Stereochemistry, Multi-Step Synthesis & Quantum Chemistry","Olympiad-Style Blended Calculus, Algebra & 3D Geometry"]}]'::jsonb else syllabus_json end,
  stages_json = case when stages_json is null or stages_json = '[]'::jsonb then '["Paper 1 (180M)","Paper 2 (180M)"]'::jsonb else stages_json end,
  official_source_url = coalesce(nullif(official_source_url, ''), 'https://jeeadv.ac.in'),
  description = coalesce(nullif(description, ''), 'IIT entrance with two compulsory 3-hour papers featuring single-correct, multi-correct (partial credit), and NAT questions.')
where slug = 'jee-advanced';

insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Physics', 'physics', 36, 120, 1
from public.exams e
where e.slug = 'jee-advanced'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'physics' or lower(s.name) = lower('Physics'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Chemistry', 'chemistry', 36, 120, 2
from public.exams e
where e.slug = 'jee-advanced'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'chemistry' or lower(s.name) = lower('Chemistry'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Mathematics', 'mathematics', 36, 120, 3
from public.exams e
where e.slug = 'jee-advanced'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'mathematics' or lower(s.name) = lower('Mathematics'))
  );

insert into public.exams (category_id, name, slug, description, is_active, official_source_url, stages_json, pattern_json, syllabus_json)
select c.id, 'NEET UG', 'neet-ug', 'Revised 2026 national offline OMR exam for MBBS, BDS, BAMS, BHMS & B.Sc Nursing: 180 compulsory MCQs / 720M / 3 hrs.', true, 'https://neet.nta.nic.in', '["Offline OMR (180 Compulsory MCQs)"]'::jsonb, '{"questions":180,"marks":720,"duration_minutes":180,"positive_marks":4,"negative_marks":1,"negative_label":"-1","summary":"180 Qs (45 Phy + 45 Chem + 90 Bio) · 720M · 180m · +4 / -1"}'::jsonb, '[{"stage":"OMR","subject":"Biology (Class 11 & 12)","topics":["Diversity, Plant & Animal Kingdoms","Cell Structure, Cycle & Biomolecules","Plant & Human Physiology","Reproduction & Genetics","Biotechnology, Ecology & Biodiversity"]},{"stage":"OMR","subject":"Physics & Chemistry","topics":["Mechanics, Thermo, EM, Optics & Modern Physics","Physical, Inorganic & Organic NCERT Chemistry"]}]'::jsonb
from public.exam_categories c
where c.slug = 'engineering-medical'
  and not exists (select 1 from public.exams e where e.slug = 'neet-ug');
update public.exams
set
  syllabus_json = case when syllabus_json is null or syllabus_json = '[]'::jsonb then '[{"stage":"OMR","subject":"Biology (Class 11 & 12)","topics":["Diversity, Plant & Animal Kingdoms","Cell Structure, Cycle & Biomolecules","Plant & Human Physiology","Reproduction & Genetics","Biotechnology, Ecology & Biodiversity"]},{"stage":"OMR","subject":"Physics & Chemistry","topics":["Mechanics, Thermo, EM, Optics & Modern Physics","Physical, Inorganic & Organic NCERT Chemistry"]}]'::jsonb else syllabus_json end,
  stages_json = case when stages_json is null or stages_json = '[]'::jsonb then '["Offline OMR (180 Compulsory MCQs)"]'::jsonb else stages_json end,
  official_source_url = coalesce(nullif(official_source_url, ''), 'https://neet.nta.nic.in'),
  description = coalesce(nullif(description, ''), 'Revised 2026 national offline OMR exam for MBBS, BDS, BAMS, BHMS & B.Sc Nursing: 180 compulsory MCQs / 720M / 3 hrs.')
where slug = 'neet-ug';

insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Physics', 'physics', 45, 180, 1
from public.exams e
where e.slug = 'neet-ug'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'physics' or lower(s.name) = lower('Physics'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Chemistry', 'chemistry', 45, 180, 2
from public.exams e
where e.slug = 'neet-ug'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'chemistry' or lower(s.name) = lower('Chemistry'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Biology', 'biology', 90, 360, 3
from public.exams e
where e.slug = 'neet-ug'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'biology' or lower(s.name) = lower('Biology'))
  );

insert into public.exams (category_id, name, slug, description, is_active, official_source_url, stages_json, pattern_json, syllabus_json)
select c.id, 'GATE', 'gate-2026', 'IIT-conducted CBT for M.Tech, Ph.D & PSUs across 30 disciplines using MCQ, MSQ (0 neg), and NAT (0 neg).', true, 'https://gate2026.iitg.ac.in', '["CBT (65 Qs / 100M / 3 hrs)"]'::jsonb, '{"questions":65,"marks":100,"duration_minutes":180,"positive_marks":1.54,"negative_marks":0.51,"negative_label":"-1/3 (MCQ)","summary":"65 Qs (10 GA + 55 Core/Engg Math) · 100M · 180m · MSQ/NAT 0 Neg."}'::jsonb, '[{"stage":"CBT","subject":"Engineering Mathematics","topics":["Linear Algebra & Eigenvalues","Calculus & Vector Calculus","Differential Equations","Probability, Statistics & Numerical Methods"]},{"stage":"CBT","subject":"Core Disciplines","topics":["CS: Discrete, DL, COA, DSA, Algo, TOC, Compiler, OS, DBMS, CN","DA: Prob/Stat, Linear Algebra, Python/DSA, ML & AI","EE/EC/ME/CE Core Engineering Papers"]}]'::jsonb
from public.exam_categories c
where c.slug = 'engineering-medical'
  and not exists (select 1 from public.exams e where e.slug = 'gate-2026');
update public.exams
set
  syllabus_json = case when syllabus_json is null or syllabus_json = '[]'::jsonb then '[{"stage":"CBT","subject":"Engineering Mathematics","topics":["Linear Algebra & Eigenvalues","Calculus & Vector Calculus","Differential Equations","Probability, Statistics & Numerical Methods"]},{"stage":"CBT","subject":"Core Disciplines","topics":["CS: Discrete, DL, COA, DSA, Algo, TOC, Compiler, OS, DBMS, CN","DA: Prob/Stat, Linear Algebra, Python/DSA, ML & AI","EE/EC/ME/CE Core Engineering Papers"]}]'::jsonb else syllabus_json end,
  stages_json = case when stages_json is null or stages_json = '[]'::jsonb then '["CBT (65 Qs / 100M / 3 hrs)"]'::jsonb else stages_json end,
  official_source_url = coalesce(nullif(official_source_url, ''), 'https://gate2026.iitg.ac.in'),
  description = coalesce(nullif(description, ''), 'IIT-conducted CBT for M.Tech, Ph.D & PSUs across 30 disciplines using MCQ, MSQ (0 neg), and NAT (0 neg).')
where slug = 'gate-2026';

insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General Aptitude', 'general-aptitude', 10, 15, 1
from public.exams e
where e.slug = 'gate-2026'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'general-aptitude' or lower(s.name) = lower('General Aptitude'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Core Subject & Engineering Mathematics', 'core-subject-engineering-mathematics', 55, 85, 2
from public.exams e
where e.slug = 'gate-2026'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'core-subject-engineering-mathematics' or lower(s.name) = lower('Core Subject & Engineering Mathematics'))
  );

insert into public.exams (category_id, name, slug, description, is_active, official_source_url, stages_json, pattern_json, syllabus_json)
select c.id, 'CUET UG', 'cuet-ug', 'NTA CBT for 200+ Central/State Universities across 37 subjects (13 Languages + 23 Domain + GAT), up to 5 subjects.', true, 'https://cuet.nta.nic.in', '["CBT (Up to 5 Subjects)"]'::jsonb, '{"questions":50,"marks":250,"duration_minutes":60,"positive_marks":5,"negative_marks":1,"negative_label":"-1","summary":"50 Qs/subj · 250M · 60m · +5 / -1 (max 5 subjects)"}'::jsonb, '[{"stage":"CBT","subject":"CUET UG 2026","topics":["RC, Vocab & Grammar (Languages)","NCERT Class 12 Syllabus (23 Domain Subjects)","GK, CA, Class 8 Maths & Reasoning (GAT)"]}]'::jsonb
from public.exam_categories c
where c.slug = 'engineering-medical'
  and not exists (select 1 from public.exams e where e.slug = 'cuet-ug');
update public.exams
set
  syllabus_json = case when syllabus_json is null or syllabus_json = '[]'::jsonb then '[{"stage":"CBT","subject":"CUET UG 2026","topics":["RC, Vocab & Grammar (Languages)","NCERT Class 12 Syllabus (23 Domain Subjects)","GK, CA, Class 8 Maths & Reasoning (GAT)"]}]'::jsonb else syllabus_json end,
  stages_json = case when stages_json is null or stages_json = '[]'::jsonb then '["CBT (Up to 5 Subjects)"]'::jsonb else stages_json end,
  official_source_url = coalesce(nullif(official_source_url, ''), 'https://cuet.nta.nic.in'),
  description = coalesce(nullif(description, ''), 'NTA CBT for 200+ Central/State Universities across 37 subjects (13 Languages + 23 Domain + GAT), up to 5 subjects.')
where slug = 'cuet-ug';

insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Languages (Section I)', 'languages', 50, 250, 1
from public.exams e
where e.slug = 'cuet-ug'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'languages' or lower(s.name) = lower('Languages (Section I)'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Domain Subjects (Section II)', 'domain-subjects', 50, 250, 2
from public.exams e
where e.slug = 'cuet-ug'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'domain-subjects' or lower(s.name) = lower('Domain Subjects (Section II)'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'General Test (Section III)', 'general-test', 50, 250, 3
from public.exams e
where e.slug = 'cuet-ug'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'general-test' or lower(s.name) = lower('General Test (Section III)'))
  );

insert into public.exams (category_id, name, slug, description, is_active, official_source_url, stages_json, pattern_json, syllabus_json)
select c.id, 'BITSAT', 'bitsat', 'BITS Pilani computer-based admission test (150 std + 12 bonus Qs, raw score ranking, +3 / -1).', true, 'https://www.bitsadmission.com', '["CBT (150 + 12 Bonus Qs)"]'::jsonb, '{"questions":150,"marks":450,"duration_minutes":180,"positive_marks":3,"negative_marks":1,"negative_label":"-1","summary":"150 Qs (450M) + 12 Bonus (486M max) · 180m · +3 / -1"}'::jsonb, '[{"stage":"CBT","subject":"BITSAT 2026","topics":["NCERT Class 11–12 Physics & Chemistry","Mathematics or Biology","English Proficiency & Logical Reasoning"]}]'::jsonb
from public.exam_categories c
where c.slug = 'engineering-medical'
  and not exists (select 1 from public.exams e where e.slug = 'bitsat');
update public.exams
set
  syllabus_json = case when syllabus_json is null or syllabus_json = '[]'::jsonb then '[{"stage":"CBT","subject":"BITSAT 2026","topics":["NCERT Class 11–12 Physics & Chemistry","Mathematics or Biology","English Proficiency & Logical Reasoning"]}]'::jsonb else syllabus_json end,
  stages_json = case when stages_json is null or stages_json = '[]'::jsonb then '["CBT (150 + 12 Bonus Qs)"]'::jsonb else stages_json end,
  official_source_url = coalesce(nullif(official_source_url, ''), 'https://www.bitsadmission.com'),
  description = coalesce(nullif(description, ''), 'BITS Pilani computer-based admission test (150 std + 12 bonus Qs, raw score ranking, +3 / -1).')
where slug = 'bitsat';

insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Physics', 'physics', 40, 120, 1
from public.exams e
where e.slug = 'bitsat'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'physics' or lower(s.name) = lower('Physics'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Chemistry', 'chemistry', 40, 120, 2
from public.exams e
where e.slug = 'bitsat'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'chemistry' or lower(s.name) = lower('Chemistry'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Mathematics / Biology', 'mathematics-biology', 45, 135, 3
from public.exams e
where e.slug = 'bitsat'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'mathematics-biology' or lower(s.name) = lower('Mathematics / Biology'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'English & Logical Reasoning', 'english-logical-reasoning', 25, 75, 4
from public.exams e
where e.slug = 'bitsat'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'english-logical-reasoning' or lower(s.name) = lower('English & Logical Reasoning'))
  );

insert into public.exams (category_id, name, slug, description, is_active, official_source_url, stages_json, pattern_json, syllabus_json)
select c.id, 'VITEEE', 'viteee', 'VIT Vellore engineering CBT introducing negative marking (+4 / -1) for the first time in 2026 across 125 MCQs.', true, 'https://viteee.vit.ac.in', '["CBT (125 MCQs / 2.5 hrs)"]'::jsonb, '{"questions":125,"marks":500,"duration_minutes":150,"positive_marks":4,"negative_marks":1,"negative_label":"-1 (NEW 2026)","summary":"125 Qs · 500M · 150m · +4 / -1 (New Negative Marking in 2026)"}'::jsonb, '[{"stage":"CBT","subject":"VITEEE 2026","topics":["NCERT Class 11–12 PCM/B","Comprehension & Grammar","Data Interpretation & Reasoning"]}]'::jsonb
from public.exam_categories c
where c.slug = 'engineering-medical'
  and not exists (select 1 from public.exams e where e.slug = 'viteee');
update public.exams
set
  syllabus_json = case when syllabus_json is null or syllabus_json = '[]'::jsonb then '[{"stage":"CBT","subject":"VITEEE 2026","topics":["NCERT Class 11–12 PCM/B","Comprehension & Grammar","Data Interpretation & Reasoning"]}]'::jsonb else syllabus_json end,
  stages_json = case when stages_json is null or stages_json = '[]'::jsonb then '["CBT (125 MCQs / 2.5 hrs)"]'::jsonb else stages_json end,
  official_source_url = coalesce(nullif(official_source_url, ''), 'https://viteee.vit.ac.in'),
  description = coalesce(nullif(description, ''), 'VIT Vellore engineering CBT introducing negative marking (+4 / -1) for the first time in 2026 across 125 MCQs.')
where slug = 'viteee';

insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Mathematics / Biology', 'mathematics-biology', 40, 160, 1
from public.exams e
where e.slug = 'viteee'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'mathematics-biology' or lower(s.name) = lower('Mathematics / Biology'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Physics', 'physics', 35, 140, 2
from public.exams e
where e.slug = 'viteee'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'physics' or lower(s.name) = lower('Physics'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Chemistry', 'chemistry', 35, 140, 3
from public.exams e
where e.slug = 'viteee'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'chemistry' or lower(s.name) = lower('Chemistry'))
  );
insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)
select e.id, 'Aptitude & English', 'aptitude-english', 15, 60, 4
from public.exams e
where e.slug = 'viteee'
  and not exists (
    select 1 from public.exam_subjects s
    where s.exam_id = e.id and (s.slug = 'aptitude-english' or lower(s.name) = lower('Aptitude & English'))
  );

commit;
