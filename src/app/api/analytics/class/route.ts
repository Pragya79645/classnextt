import { NextRequest, NextResponse } from 'next/server';
import { collection, query, where, getDocs, doc, getDoc, orderBy } from 'firebase/firestore';
import { db } from '@/lib/firebase';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const teacherId = searchParams.get('teacherId');

    if (!teacherId) {
      return NextResponse.json(
        { error: 'Teacher ID is required' },
        { status: 400 }
      );
    }

    // Get all quizzes created by this teacher (remove orderBy to avoid index issues)
    const quizzesQuery = query(
      collection(db, 'quizzes'),
      where('teacherId', '==', teacherId)
    );

    const quizzesSnapshot = await getDocs(quizzesQuery);
    const quizzes = quizzesSnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data
      };
    });

    // Get all quiz attempts for these quizzes
    const quizIds = quizzes.map(quiz => quiz.id);
    const allAttempts: any[] = [];
    
    if (quizIds.length > 0) {
      // Note: Firestore doesn't support 'in' queries with more than 10 items
      // For production, you might need to batch these queries
      try {
        const attemptsQuery = query(
          collection(db, 'quizAttempts'),
          where('quizId', 'in', quizIds.slice(0, 10)) // Limit to first 10 quizzes
        );

        const attemptsSnapshot = await getDocs(attemptsQuery);
        allAttempts.push(...attemptsSnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })));
      } catch (attemptError) {
        console.log('No quiz attempts found or error fetching attempts:', attemptError);
        // Continue with empty attempts array
      }
    }

    // Calculate class statistics
    const quizStats = quizzes.map(quiz => {
      const quizAttempts = allAttempts.filter(attempt => attempt.quizId === quiz.id);
      const totalAttempts = quizAttempts.length;
      const avgScore = totalAttempts > 0 
        ? Math.round(quizAttempts.reduce((sum, attempt) => sum + (attempt.accuracy || 0), 0) / totalAttempts)
        : 0;

      return {
        quizId: quiz.id,
        title: (quiz as any).title || 'Untitled Quiz',
        totalAttempts,
        avgScore,
        createdAt: (quiz as any).createdAt
      };
    });

    // Find lowest-performing students
    const studentPerformance: Record<string, { name: string; scores: number[]; avgScore: number }> = {};
    
    for (const attempt of allAttempts) {
      const studentId = attempt.studentId;
      
      if (!studentId) continue; // Skip attempts without student ID
      
      if (!studentPerformance[studentId]) {
        try {
          // Get student info
          const studentDoc = await getDoc(doc(db, 'users', studentId));
          const studentData = studentDoc.exists() ? studentDoc.data() : { name: 'Unknown Student' };
          
          studentPerformance[studentId] = {
            name: studentData.name || 'Unknown Student',
            scores: [],
            avgScore: 0
          };
        } catch (error) {
          console.error('Error fetching student data:', error);
          studentPerformance[studentId] = {
            name: 'Unknown Student',
            scores: [],
            avgScore: 0
          };
        }
      }
      
      studentPerformance[studentId].scores.push(attempt.accuracy || 0);
    }

    // Calculate average scores and sort by performance
    const lowestPerforming = Object.entries(studentPerformance)
      .map(([studentId, data]) => {
        const avgScore = data.scores.length > 0 
          ? Math.round(data.scores.reduce((sum, score) => sum + score, 0) / data.scores.length)
          : 0;
        
        return {
          studentId,
          name: data.name,
          avgScore,
          totalQuizzes: data.scores.length
        };
      })
      .sort((a, b) => a.avgScore - b.avgScore)
      .slice(0, 10); // Top 10 lowest performing

    // Calculate topic difficulty (which topics students struggle with most)
    const topicDifficulty: Record<string, { attempts: number; failures: number }> = {};
    
    allAttempts.forEach(attempt => {
      const { weakTopics = [] } = attempt;
      weakTopics.forEach((topic: string) => {
        if (!topicDifficulty[topic]) {
          topicDifficulty[topic] = { attempts: 0, failures: 0 };
        }
        topicDifficulty[topic].attempts++;
        topicDifficulty[topic].failures++;
      });
    });

    const topicHeatmap = Object.entries(topicDifficulty)
      .map(([topic, stats]) => ({
        topic,
        difficultyScore: stats.attempts > 0 ? Math.round((stats.failures / stats.attempts) * 100) : 0,
        totalAttempts: stats.attempts
      }))
      .sort((a, b) => b.difficultyScore - a.difficultyScore)
      .slice(0, 10);

    return NextResponse.json({
      quizStats,
      lowestPerforming,
      topicHeatmap,
      totalStudents: Object.keys(studentPerformance).length,
      totalQuizzes: quizzes.length,
      totalAttempts: allAttempts.length
    });

  } catch (error) {
    console.error('Error fetching class analytics:', error);
    
    // Log more specific error information
    if (error instanceof Error) {
      console.error('Error message:', error.message);
      console.error('Error stack:', error.stack);
    }
    
    return NextResponse.json(
      { error: 'Failed to fetch class analytics', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
