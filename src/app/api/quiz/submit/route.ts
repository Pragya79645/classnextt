import { NextRequest, NextResponse } from 'next/server';
import { doc, getDoc, setDoc, updateDoc, collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';

export async function POST(request: NextRequest) {
  try {
    const { quizId, studentId, answers } = await request.json();

    if (!quizId || !studentId || !answers) {
      return NextResponse.json(
        { error: 'Missing required fields: quizId, studentId, answers' },
        { status: 400 }
      );
    }

    // Get quiz data to compare answers
    const quizDoc = await getDoc(doc(db, 'quizzes', quizId));
    if (!quizDoc.exists()) {
      return NextResponse.json({ error: 'Quiz not found' }, { status: 404 });
    }

    const quizData = quizDoc.data();
    const { questions } = quizData;

    // Auto-grade the quiz
    let correctAnswers = 0;
    const weakTopics: string[] = [];
    const total = questions.length;

    questions.forEach((question: any, index: number) => {
      const studentAnswer = answers[index];
      const correctAnswer = question.correctAnswer;
      
      if (studentAnswer === correctAnswer) {
        correctAnswers++;
      } else {
        // Track weak topics based on question topics/categories
        if (question.topic) {
          weakTopics.push(question.topic);
        }
      }
    });

    const score = correctAnswers;
    const accuracy = Math.round((correctAnswers / total) * 100);

    // Save quiz attempt
    const attemptData = {
      quizId,
      studentId,
      score,
      total,
      accuracy,
      weakTopics,
      timeTaken: 0, // You can implement timer later
      createdAt: serverTimestamp(),
      answers,
    };

    const attemptRef = await addDoc(collection(db, 'quizAttempts'), attemptData);

    // Update student performance summary
    const studentDocRef = doc(db, 'users', studentId);
    const studentDoc = await getDoc(studentDocRef);
    
    if (studentDoc.exists()) {
      const userData = studentDoc.data();
      const currentPerformance = userData.performance || {
        avgScore: 0,
        totalQuizzes: 0,
        weakTopics: [],
        lastActive: null
      };

      // Calculate new average score
      const newTotalQuizzes = currentPerformance.totalQuizzes + 1;
      const newAvgScore = Math.round(
        ((currentPerformance.avgScore * currentPerformance.totalQuizzes) + accuracy) / newTotalQuizzes
      );

      // Update weak topics (combine and deduplicate)
      const updatedWeakTopics = Array.from(
        new Set([...currentPerformance.weakTopics, ...weakTopics])
      );

      await updateDoc(studentDocRef, {
        'performance.avgScore': newAvgScore,
        'performance.totalQuizzes': newTotalQuizzes,
        'performance.weakTopics': updatedWeakTopics,
        'performance.lastActive': serverTimestamp(),
      });
    }

    return NextResponse.json({
      success: true,
      attemptId: attemptRef.id,
      score,
      total,
      accuracy,
      weakTopics,
    });

  } catch (error) {
    console.error('Error submitting quiz:', error);
    return NextResponse.json(
      { error: 'Failed to submit quiz' },
      { status: 500 }
    );
  }
}
