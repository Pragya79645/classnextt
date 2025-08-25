import { NextRequest, NextResponse } from 'next/server';
import { doc, getDoc, collection, query, where, orderBy, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase';

export async function GET(
  request: NextRequest,
  { params }: { params: { studentId: string } }
) {
  try {
    const { studentId } = params;

    if (!studentId) {
      return NextResponse.json(
        { error: 'Student ID is required' },
        { status: 400 }
      );
    }

    // Get student's performance summary
    const studentDoc = await getDoc(doc(db, 'users', studentId));
    if (!studentDoc.exists()) {
      return NextResponse.json({ error: 'Student not found' }, { status: 404 });
    }

    const userData = studentDoc.data();
    const performance = userData.performance || {
      avgScore: 0,
      totalQuizzes: 0,
      weakTopics: [],
      lastActive: null
    };

    // Get student's quiz attempts (for charts)
    const attemptsQuery = query(
      collection(db, 'quizAttempts'),
      where('studentId', '==', studentId),
      orderBy('createdAt', 'asc')
    );

    const attemptsSnapshot = await getDocs(attemptsQuery);
    const attempts = attemptsSnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        createdAt: data.createdAt?.toDate?.()?.toISOString() || null
      };
    });

    // Calculate topic mastery
    const topicStats: Record<string, { correct: number; total: number }> = {};
    
    attempts.forEach(attempt => {
      const { weakTopics = [], total, score } = attempt as any;
      
      // Track all topics attempted (assuming each question has a topic)
      // For now, we'll use weakTopics to identify struggling areas
      weakTopics.forEach((topic: string) => {
        if (!topicStats[topic]) {
          topicStats[topic] = { correct: 0, total: 0 };
        }
        topicStats[topic].total++;
      });
    });

    const topicMastery = Object.entries(topicStats).map(([topic, stats]) => ({
      topic,
      accuracy: stats.total > 0 ? Math.round(((stats.total - stats.correct) / stats.total) * 100) : 0,
      isWeak: stats.total > 2 // Consider weak if struggled with 3+ times
    }));

    return NextResponse.json({
      performance,
      attempts,
      topicMastery,
      studentInfo: {
        name: userData.name,
        email: userData.email
      }
    });

  } catch (error) {
    console.error('Error fetching performance:', error);
    return NextResponse.json(
      { error: 'Failed to fetch performance data' },
      { status: 500 }
    );
  }
}
