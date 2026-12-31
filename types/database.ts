import type { AccountStatus, UserRole } from "./index";

export type StudentType = "school" | "external";
export type CoursePillar = "sgk_kntt" | "python" | "ai_for_students" | "office_skills";
export type CourseLevel = "basic" | "intermediate" | "advanced";

export type LessonBlockType =
  | "rich_text"
  | "video"
  | "ispring"
  | "attachments"
  | "callout_enrichment"
  | "quick_exercise"
  | "python_playground"
  | "practice_assignment"
  | "prompt_lab"
  | "nocode_ai_lab";

export type LessonCompletionRule = "manual" | "all_exercises";

export type QuestionType =
  | "single_choice"
  | "multi_choice"
  | "true_false_group"
  | "short_answer"
  | "drag_match"
  | "drag_order"
  | "fill_blank"
  | "python_practice";

export type QuestionDifficulty = "nhan_biet" | "thong_hieu" | "van_dung" | "van_dung_cao";
export type TfScoringMode = "gdpt_stepped" | "equal_25";
export type AnnouncementScope = "public" | "school" | "grade" | "class";
export type AttachmentRole = "starter_file" | "solution_file" | "reference";

export interface School {
  id: string;
  code: string;
  name: string;
  platform_name: string;
  logo_url: string | null;
  address: string | null;
  contact_email: string | null;
  certificate_issuer_name: string;
  allow_external_register: boolean;
  settings_json: Record<string, unknown>;
}

export interface SchoolClass {
  id: string;
  school_id: string;
  name: string;
  grade_level: number;
  join_code: string;
  homeroom_teacher_name: string | null;
  school_year: string | null;
  is_active: boolean;
  created_at: string;
}

export interface Profile {
  id: string;
  school_id: string;
  role: UserRole;
  student_type: StudentType | null;
  status: AccountStatus;
  username: string;
  auth_email: string;
  student_code: string | null;
  full_name: string;
  avatar_url: string | null;
  date_of_birth: string | null;
  contact_email: string | null;
  class_id: string | null;
  grade_level: number | null;
  must_change_password: boolean;
  last_login_at: string | null;
  created_at: string;
  class?: Pick<SchoolClass, "id" | "name" | "grade_level" | "join_code"> | null;
}

export interface CourseCategory {
  id: string;
  school_id: string;
  pillar: CoursePillar;
  slug: string;
  name: string;
  short_description: string | null;
  icon_name: string;
  sort_order: number;
}

export interface Course {
  id: string;
  school_id: string;
  category_id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  description_html: string | null;
  cover_image_url: string | null;
  grade_level: number | null;
  level: CourseLevel;
  track_tag: string | null;
  estimated_hours: number;
  cert_min_lesson_percent: number;
  cert_min_test_percent: number;
  xp_completion_bonus: number;
  sort_order: number;
  is_published: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  category?: CourseCategory | null;
}

export interface CourseModule {
  id: string;
  school_id: string;
  course_id: string;
  title: string;
  description: string | null;
  sort_order: number;
  is_published: boolean;
}

export interface Lesson {
  id: string;
  school_id: string;
  course_id: string;
  module_id: string;
  slug: string;
  title: string;
  summary: string | null;
  estimated_minutes: number;
  has_enrichment: boolean;
  completion_rule: LessonCompletionRule;
  xp_reward: number;
  sort_order: number;
  is_published: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface LessonBlock {
  id: string;
  school_id: string;
  lesson_id: string;
  block_type: LessonBlockType;
  title: string | null;
  payload_json: Record<string, unknown>;
  question_id: string | null;
  sort_order: number;
}

export interface LessonAttachment {
  id: string;
  school_id: string;
  lesson_id: string;
  attachment_role: AttachmentRole;
  title: string;
  file_url: string;
  storage_key: string;
  mime_type: string;
  file_size_bytes: number;
  sort_order: number;
}

export interface ExerciseProgressEntry {
  passed: boolean;
  last_ratio?: number;
  attempts: number;
  last_answered_at?: string;
}

export interface LessonProgress {
  user_id: string;
  lesson_id: string;
  course_id: string;
  is_completed: boolean;
  completed_at: string | null;
  is_bookmarked: boolean;
  exercises_state_json: Record<string, ExerciseProgressEntry>;
  last_viewed_at: string;
}

export interface ChoiceItem {
  id: string;
  html: string;
}

export interface PairItem {
  id: string;
  text: string;
}

export interface Question {
  id: string;
  school_id: string;
  pillar: CoursePillar;
  grade_level: number | null;
  question_type: QuestionType;
  difficulty: QuestionDifficulty;
  prompt_html: string;
  prompt_json?: Record<string, unknown> | null;
  options_json: Record<string, unknown>;
  answer_key_json: Record<string, unknown>;
  explanation_html: string | null;
  tags: string[];
  is_archived: boolean;
  created_by: string | null;
  created_at: string;
}

export interface PythonVisibleTest {
  id: string;
  stdin: string;
  expected_output: string;
  note?: string;
}

export interface PythonHiddenTestHashed {
  id: string;
  stdin: string;
  expected_sha256: string;
  checker_mode: PythonCheckerMode;
}

export type PythonCheckerMode = "trimmed_lines" | "exact";
export type PythonSandboxMode = "standard" | "turtle";

export interface PythonPracticeRun {
  source_code: string;
  passed_tests: number;
  total_tests: number;
  is_all_passed: boolean;
  attempts_count: number;
  execution_time_ms: number | null;
  first_passed_at: string | null;
  updated_at: string;
}

export interface PythonExercisePayload {
  question_id: string;
  difficulty: QuestionDifficulty;
  prompt_html: string;
  mode: PythonSandboxMode;
  starter_code: string;
  time_limit_ms: number;
  checker_mode: PythonCheckerMode;
  allow_solution_after_pass: boolean;
  visible_tests: PythonVisibleTest[];
  hidden_tests: PythonHiddenTestHashed[];
  explanation_html: string | null;
  reference_solution: string | null;
  last_run: PythonPracticeRun | null;
}

export interface PythonSavedSnippet {
  id: string;
  user_id: string;
  title: string;
  mode: PythonSandboxMode;
  source_code: string;
  stdin_text: string;
  created_at: string;
  updated_at: string;
}

export interface SanitizedQuickExercise {
  block_id: string;
  question_id: string;
  question_type: QuestionType;
  difficulty: QuestionDifficulty;
  prompt_html: string;
  options_json: Record<string, unknown>;
  required_for_completion: boolean;
  hint: string | null;
  progress: ExerciseProgressEntry | null;
}

export interface CourseFinalTest {
  id: string;
  school_id: string;
  course_id: string;
  title: string;
  description: string | null;
  pass_percent: number;
  time_limit_minutes: number | null;
  shuffle_questions: boolean;
  shuffle_options: boolean;
  tf_scoring_mode: TfScoringMode;
  xp_reward: number;
  is_published: boolean;
}

export interface FinalTestSnapshotQuestion {
  question_id: string;
  question_type: QuestionType;
  difficulty: QuestionDifficulty;
  points: number;
  prompt_html: string;
  options_json: Record<string, unknown>;
}

export interface TestAttempt {
  id: string;
  test_id: string;
  course_id: string;
  student_id: string;
  attempt_number: number;
  status: "in_progress" | "submitted";
  question_snapshot_json: FinalTestSnapshotQuestion[];
  answers_json: Record<string, unknown>;
  started_at: string;
  submitted_at: string | null;
  earned_points: number | null;
  max_points: number | null;
  score_percent: number | null;
  is_passed: boolean;
}

export interface TestReviewItem {
  question_id: string;
  question_type: QuestionType;
  points: number;
  earned_points: number;
  is_correct: boolean;
  prompt_html: string;
  options_json: Record<string, unknown>;
  student_answer: Record<string, unknown> | null;
  answer_key_json: Record<string, unknown>;
  explanation_html: string | null;
}

export interface TestReviewResponse {
  attempt_id: string;
  attempt_number: number;
  test_title: string;
  pass_percent: number;
  earned_points: number;
  max_points: number;
  score_percent: number;
  is_passed: boolean;
  submitted_at: string;
  items: TestReviewItem[];
}

export interface Announcement {
  id: string;
  school_id: string;
  title: string;
  content_html: string;
  attachment_url: string | null;
  target_scope: AnnouncementScope;
  target_grade: number | null;
  target_class_id: string | null;
  is_pinned: boolean;
  is_published: boolean;
  published_at: string;
}

export interface UserNotification {
  id: string;
  user_id: string;
  title: string;
  body: string | null;
  category: string;
  link_url: string | null;
  is_read: boolean;
  read_at: string | null;
  created_at: string;
}

export interface PracticeRubricCriterion {
  id: string;
  title: string;
  description?: string;
  points: number;
}

export interface PracticeAssignment {
  id: string;
  school_id: string;
  lesson_id: string;
  title: string;
  instructions_html: string;
  allowed_extensions: string[];
  max_file_size_mb: number;
  starter_file_url: string | null;
  starter_file_name: string | null;
  solution_file_url: string | null;
  solution_file_name: string | null;
  rubric_json: PracticeRubricCriterion[];
  xp_reward: number;
}

export type SubmissionStatus = "submitted" | "needs_revision" | "approved";

export interface PracticeSubmission {
  id: string;
  school_id: string;
  practice_assignment_id: string;
  student_id: string;
  class_id_snapshot: string | null;
  version_number: number;
  file_url: string;
  storage_key: string;
  file_name: string;
  file_size_bytes: number;
  student_note: string | null;
  status: SubmissionStatus;
  teacher_score: number | null;
  teacher_feedback: string | null;
  graded_by: string | null;
  graded_at: string | null;
  is_showcased: boolean;
  showcase_note: string | null;
  showcased_at: string | null;
  created_at: string;
}

export type TitleColorToken = "primary" | "success" | "warning" | "info" | "secondary";

export interface GamificationTitle {
  id: string;
  code: string;
  name: string;
  description: string | null;
  color_token: TitleColorToken;
  rule_key: string;
  rule_threshold: number;
}

export interface GamificationBadge {
  id: string;
  code: string;
  name: string;
  description: string | null;
  icon_name: string;
  rule_key: string;
  rule_threshold: number;
  xp_bonus: number;
}

export interface StudentGamification {
  user_id: string;
  total_xp: number;
  current_level: number;
  current_streak: number;
  longest_streak: number;
  last_active_date: string | null;
  equipped_title_id: string | null;
  equipped_title?: Pick<GamificationTitle, "id" | "name" | "color_token"> | null;
}

export interface DailyQuestItem {
  template_id: string;
  code: string;
  title: string;
  target_count: number;
  xp_reward: number;
  progress_count: number;
  is_completed: boolean;
}

export interface LeaderboardEntry {
  user_id: string;
  full_name: string;
  username: string;
  student_type: StudentType | null;
  grade_level: number | null;
  class_name: string | null;
  current_level: number;
  current_streak: number;
  title_name: string | null;
  title_color: TitleColorToken | null;
  score_xp: number;
  rank_pos: number;
}

export interface ShowcaseItem {
  id: string;
  assignment_title: string;
  lesson_title: string;
  lesson_slug: string;
  course_title: string;
  course_slug: string;
  pillar: CoursePillar;
  pillar_name: string;
  student_name: string;
  class_name: string | null;
  grade_level: number | null;
  title_name: string | null;
  title_color: TitleColorToken | null;
  file_url: string;
  file_name: string;
  teacher_score: number | null;
  showcase_note: string | null;
  showcased_at: string | null;
}

export interface CertificateRecord {
  id: string;
  course_id: string;
  verification_code: string;
  student_full_name: string;
  course_title: string;
  pillar_name: string;
  school_name: string;
  issuer_name: string;
  completion_percent: number;
  final_test_score: number;
  issued_at: string;
}

export interface LessonCommentItem {
  id: string;
  lesson_id: string;
  user_id: string;
  parent_id: string | null;
  content: string;
  is_pinned: boolean;
  is_hidden: boolean;
  created_at: string;
  author_name: string;
  author_role: "student" | "teacher" | "admin";
  author_title_name: string | null;
  author_title_color: TitleColorToken | null;
}

export const PILLAR_LABELS: Record<CoursePillar, string> = {
  sgk_kntt: "SGK Tin học 6–9 (KNTT)",
  python: "Lập trình Python",
  ai_for_students: "AI cho học sinh",
  office_skills: "Tin học văn phòng",
};

export const LEVEL_LABELS: Record<CourseLevel, string> = {
  basic: "Cơ bản",
  intermediate: "Trung cấp",
  advanced: "Nâng cao",
};

export const QUESTION_TYPE_LABELS: Record<QuestionType, string> = {
  single_choice: "Trắc nghiệm 1 đáp án",
  multi_choice: "Trắc nghiệm nhiều đáp án",
  true_false_group: "Đúng / Sai (4 ý GDPT 2018)",
  short_answer: "Trả lời ngắn",
  drag_match: "Kéo thả ghép cặp",
  drag_order: "Kéo thả sắp xếp thứ tự",
  fill_blank: "Điền từ / công thức vào chỗ trống",
  python_practice: "Lập trình Python (Chấm test tự động)",
};

export const DIFFICULTY_LABELS: Record<QuestionDifficulty, string> = {
  nhan_biet: "Nhận biết",
  thong_hieu: "Thông hiểu",
  van_dung: "Vận dụng",
  van_dung_cao: "Vận dụng cao",
};

export const BLOCK_TYPE_LABELS: Record<LessonBlockType, string> = {
  rich_text: "Nội dung văn bản & Công thức",
  video: "Video bài giảng (YouTube / R2)",
  ispring: "Bài giảng tương tác iSpring HTML5",
  attachments: "File mẫu & Tài liệu tải về",
  callout_enrichment: "Hộp Mở rộng & Nâng cao / Ghi chú",
  quick_exercise: "Bài tập tương tác xen kẽ",
  python_playground: "Khối chạy code Python & Turtle",
  practice_assignment: "Nộp sản phẩm thực hành (Phase 3)",
  prompt_lab: "Phòng lab thực hành Prompt (Phase 4)",
  nocode_ai_lab: "Lab tạo mô hình AI không code (Phase 4)",
};

export const ATTACHMENT_ROLE_LABELS: Record<AttachmentRole, string> = {
  starter_file: "File mẫu thực hành",
  solution_file: "Bài giải đối chiếu",
  reference: "Tài liệu tham khảo",
};

export const GRADE_LEVELS = [6, 7, 8, 9] as const;
