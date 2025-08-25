import { NextRequest, NextResponse } from 'next/server';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';

export async function GET(
  request: NextRequest,
  { params }: { params: { quizId: string } }
) {
  try {
    const { quizId } = params;

    if (!quizId) {
      return NextResponse.json(
        { error: 'Quiz ID is required' },
        { status: 400 }
      );
    }

    // Get quiz data
    const quizDoc = await getDoc(doc(db, 'quizzes', quizId));
    
    if (!quizDoc.exists()) {
      return NextResponse.json({ error: 'Quiz not found' }, { status: 404 });
    }

    const quizData = quizDoc.data();

    // Return quiz data without correct answers (for student view)
    const studentQuiz = {
      id: quizId,
      title: quizData.title,
      description: quizData.description,
      questions: quizData.questions.map((q: any, index: number) => ({
        id: index,
        question: q.question,
        options: q.options,
        topic: q.topic || 'General'
      })),
      totalQuestions: quizData.questions.length,
      createdAt: quizData.createdAt?.toDate?.()?.toISOString() || null
    };

    return NextResponse.json(studentQuiz);

  } catch (error) {
    console.error('Error fetching quiz:', error);
    return NextResponse.json(
      { error: 'Failed to fetch quiz' },
      { status: 500 }
    );
  }
}
