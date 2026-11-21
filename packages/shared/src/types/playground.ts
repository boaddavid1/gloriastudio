export interface CodeExercise {
  id: number;
  lessonId: string;
  title: string;
  instructions: string;
  initialHtml: string;
  initialCss: string;
  initialJs: string;
  solutionHtml?: string;
  solutionCss?: string;
  solutionJs?: string;
  testRubric?: Array<{
    name: string;
    selector?: string;
    checkScript?: string;
  }>;
}

export interface ExerciseSubmission {
  id?: number;
  exerciseId: number;
  userId: number;
  submittedHtml: string;
  submittedCss: string;
  submittedJs: string;
  status: 'draft' | 'submitted' | 'passed';
  createdAt?: string;
}

