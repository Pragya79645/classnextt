import { NextRequest, NextResponse } from 'next/server';
import { collection, query, where, getDocs, orderBy } from 'firebase/firestore';
import { db } from '@/lib/firebase';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const studentId = searchParams.get('studentId');

    // Get all active quizzes
    const quizzesQuery = query(
      collection(db, 'quizzes'),
      where('isActive', '==', true),
      orderBy('createdAt', 'desc')
    );

    const quizzesSnapshot = await getDocs(quizzesQuery);
    const quizzes = quizzesSnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        title: data.title,
        description: data.description,
        createdAt: data.createdAt?.toDate?.()?.toISOString() || null,
        teacherId: data.teacherId,
        questionCount: data.questions?.length || 0
      };
    });

    // If studentId is provided, also get student's attempts to show completion status
    let studentAttempts: Array<{
      quizId: string;
      score: number;
      accuracy: number;
      createdAt: string | null;
    }> = [];
    if (studentId) {
      const attemptsQuery = query(
        collection(db, 'quizAttempts'),
        where('studentId', '==', studentId)
      );
      
      const attemptsSnapshot = await getDocs(attemptsQuery);
      studentAttempts = attemptsSnapshot.docs.map(doc => ({
        quizId: doc.data().quizId,
        score: doc.data().score,
        accuracy: doc.data().accuracy,
        createdAt: doc.data().createdAt?.toDate?.()?.toISOString() || null
      }));
    }

    // Add attempt information to quizzes
    const quizzesWithAttempts = quizzes.map(quiz => {
      const attempt = studentAttempts.find(a => a.quizId === quiz.id);
      return {
        ...quiz,
        attempted: !!attempt,
        lastScore: attempt?.score || null,
        lastAccuracy: attempt?.accuracy || null,
        lastAttempt: attempt?.createdAt || null
      };
    });

    return NextResponse.json({
      quizzes: quizzesWithAttempts,
      totalQuizzes: quizzes.length
    });

  } catch (error) {
    console.error('Error fetching quizzes:', error);
    return NextResponse.json(
      { error: 'Failed to fetch quizzes' },
      { status: 500 }
    );
  }
}
