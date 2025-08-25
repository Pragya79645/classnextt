'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { motion } from 'framer-motion';
import { useToast } from '@/hooks/use-toast';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';

import QuizAttempt from '@/components/QuizAttempt';

import { 
  BookOpen, 
  Trophy, 
  Target, 
  TrendingUp, 
  Calendar,
  Clock,
  CheckCircle,
  AlertTriangle,
  BarChart3,
  Loader2,
  FileText
} from 'lucide-react';

type QuizAttemptType = {
  id: string;
  quizTitle: string;
  score: number;
  total: number;
  accuracy: number;
  completedAt: string;
  timeTaken: number;
  weakTopics: string[];
};

type PerformanceData = {
  totalQuizzes: number;
  averageScore: number;
  totalTime: number;
  recentAttempts: QuizAttemptType[];
  topicMastery: Record<string, number>;
  weakTopics: string[];
  improvements: string[];
  streakDays: number;
};

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1
    }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 }
};

export default function StudentDashboard() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [performanceData, setPerformanceData] = useState<PerformanceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentView, setCurrentView] = useState<'dashboard' | 'quizzes' | 'attempt'>('dashboard');
  const [selectedQuizId, setSelectedQuizId] = useState<string | null>(null);

  useEffect(() => {
    const fetchPerformanceData = async () => {
      if (!user?.uid) return;

      try {
        const response = await fetch(`/api/performance/${user.uid}`);
        if (response.ok) {
          const data = await response.json();
          setPerformanceData(data);
        } else {
          toast({
            variant: 'destructive',
            title: 'Error',
            description: 'Failed to load performance data'
          });
        }
      } catch (error) {
        toast({
          variant: 'destructive',
          title: 'Error',
          description: 'Failed to load performance data'
        });
      } finally {
        setLoading(false);
      }
    };

    fetchPerformanceData();
  }, [user?.uid, toast]);

  const handleStartQuiz = (quizId: string) => {
    setSelectedQuizId(quizId);
    setCurrentView('attempt');
  };

  const handleQuizComplete = (result: any) => {
    setCurrentView('dashboard');
    setSelectedQuizId(null);
    // Refresh performance data
    window.location.reload();
  };

  const handleBackToQuizzes = () => {
    setCurrentView('quizzes');
    setSelectedQuizId(null);
  };

  const handleBackToDashboard = () => {
    setCurrentView('dashboard');
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="flex items-center justify-center min-h-[400px]">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </div>
    );
  }

  // Quiz Attempt View
  if (currentView === 'attempt' && selectedQuizId) {
    return (
      <div className="p-6">
        <QuizAttempt 
          quizId={selectedQuizId}
          onComplete={handleQuizComplete}
          onBack={handleBackToQuizzes}
        />
      </div>
    );
  }

  // Quiz List View
  if (currentView === 'quizzes') {
    return (
      <div className="p-6">
        <div className="mb-6">
          <Button variant="outline" onClick={handleBackToDashboard}>
            ← Back to Dashboard
          </Button>
        </div>
        <QuizList onStartQuiz={handleStartQuiz} />
      </div>
    );
  }

  // Main Dashboard View
  if (!performanceData) {
    return (
      <div className="p-6">
        <Alert>
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            No performance data available. Complete some quizzes to see your progress!
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  const getScoreColor = (accuracy: number) => {
    if (accuracy >= 80) return 'text-green-600';
    if (accuracy >= 60) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getScoreBadgeVariant = (accuracy: number): "default" | "secondary" | "destructive" | "outline" => {
    if (accuracy >= 80) return 'default';
    if (accuracy >= 60) return 'secondary';
    return 'destructive';
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 p-6 space-y-8">
      <motion.div
        initial="hidden"
        animate="visible"
        variants={containerVariants}
        className="space-y-8"
      >
        {/* Enhanced Header */}
        <motion.div variants={itemVariants} className="relative">
          <div className="bg-gradient-to-r from-blue-600 via-purple-600 to-blue-800 rounded-2xl p-8 text-white shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="space-y-2">
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-white/20 rounded-xl backdrop-blur-sm">
                    <BookOpen className="h-8 w-8 text-white" />
                  </div>
                  <div>
                    <h1 className="text-4xl font-bold bg-gradient-to-r from-white to-blue-100 bg-clip-text text-transparent">
                      Welcome Back, {user?.displayName || 'Student'}!
                    </h1>
                    <p className="text-blue-100 text-lg">Ready to continue your learning journey?</p>
                  </div>
                </div>
              </div>
              <div className="flex items-center space-x-4">
                <Button 
                  onClick={() => setCurrentView('quizzes')} 
                  className="bg-white text-blue-600 hover:bg-blue-50 shadow-lg hover:shadow-xl transition-all duration-300 px-6 py-3 text-lg font-semibold"
                  size="lg"
                >
                  <FileText className="h-5 w-5 mr-2" />
                  Take Quiz
                </Button>
                <div className="flex items-center space-x-3 bg-white/20 backdrop-blur-sm rounded-xl px-4 py-2">
                  <Trophy className="h-6 w-6 text-yellow-300 animate-pulse" />
                  <div className="text-center">
                    <div className="text-2xl font-bold">{performanceData.streakDays}</div>
                    <div className="text-xs text-blue-100">Day Streak</div>
                  </div>
                </div>
              </div>
            </div>
            
            {/* Floating elements for visual appeal */}
            <div className="absolute top-4 right-4 w-20 h-20 bg-white/10 rounded-full blur-xl"></div>
            <div className="absolute bottom-4 left-4 w-16 h-16 bg-purple-300/20 rounded-full blur-lg"></div>
          </div>
        </motion.div>

        {/* Enhanced Quick Stats */}
        <motion.div variants={itemVariants} className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card className="bg-gradient-to-br from-blue-500 to-blue-600 text-white border-0 shadow-xl hover:shadow-2xl transition-all duration-300 hover:scale-105">
            <CardContent className="flex items-center p-6">
              <div className="p-3 bg-white/20 rounded-xl mr-4 backdrop-blur-sm">
                <BookOpen className="h-8 w-8 text-white" />
              </div>
              <div>
                <p className="text-blue-100 text-sm font-medium">Total Quizzes</p>
                <p className="text-3xl font-bold">{performanceData.totalQuizzes}</p>
                <p className="text-blue-200 text-xs">Completed</p>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-gradient-to-br from-green-500 to-green-600 text-white border-0 shadow-xl hover:shadow-2xl transition-all duration-300 hover:scale-105">
            <CardContent className="flex items-center p-6">
              <div className="p-3 bg-white/20 rounded-xl mr-4 backdrop-blur-sm">
                <Target className="h-8 w-8 text-white" />
              </div>
              <div>
                <p className="text-green-100 text-sm font-medium">Average Score</p>
                <p className="text-3xl font-bold">{performanceData.averageScore.toFixed(1)}%</p>
                <p className="text-green-200 text-xs">Accuracy</p>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-gradient-to-br from-purple-500 to-purple-600 text-white border-0 shadow-xl hover:shadow-2xl transition-all duration-300 hover:scale-105">
            <CardContent className="flex items-center p-6">
              <div className="p-3 bg-white/20 rounded-xl mr-4 backdrop-blur-sm">
                <Clock className="h-8 w-8 text-white" />
              </div>
              <div>
                <p className="text-purple-100 text-sm font-medium">Total Time</p>
                <p className="text-3xl font-bold">{Math.round(performanceData.totalTime / 60)}m</p>
                <p className="text-purple-200 text-xs">Learning Time</p>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-gradient-to-br from-orange-500 to-orange-600 text-white border-0 shadow-xl hover:shadow-2xl transition-all duration-300 hover:scale-105">
            <CardContent className="flex items-center p-6">
              <div className="p-3 bg-white/20 rounded-xl mr-4 backdrop-blur-sm">
                <TrendingUp className="h-8 w-8 text-white" />
              </div>
              <div>
                <p className="text-orange-100 text-sm font-medium">Improvements</p>
                <p className="text-3xl font-bold">{performanceData.improvements.length}</p>
                <p className="text-orange-200 text-xs">Areas Enhanced</p>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Enhanced Main Content Tabs */}
        <motion.div variants={itemVariants}>
          <Card className="bg-white/70 backdrop-blur-sm border-0 shadow-xl">
            <CardContent className="p-6">
              <Tabs defaultValue="recent" className="space-y-6">
                <TabsList className="grid w-full grid-cols-3 bg-gray-100 p-1 rounded-xl">
                  <TabsTrigger 
                    value="recent" 
                    className="data-[state=active]:bg-white data-[state=active]:shadow-md transition-all duration-200 rounded-lg font-medium"
                  >
                    <CheckCircle className="h-4 w-4 mr-2" />
                    Recent Quizzes
                  </TabsTrigger>
                  <TabsTrigger 
                    value="topics"
                    className="data-[state=active]:bg-white data-[state=active]:shadow-md transition-all duration-200 rounded-lg font-medium"
                  >
                    <BarChart3 className="h-4 w-4 mr-2" />
                    Topic Mastery
                  </TabsTrigger>
                  <TabsTrigger 
                    value="insights"
                    className="data-[state=active]:bg-white data-[state=active]:shadow-md transition-all duration-200 rounded-lg font-medium"
                  >
                    <TrendingUp className="h-4 w-4 mr-2" />
                    Insights
                  </TabsTrigger>
                </TabsList>

            <TabsContent value="recent" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Recent Quiz Attempts</CardTitle>
                  <CardDescription>Your latest quiz performances</CardDescription>
                </CardHeader>
                <CardContent>
                  {performanceData.recentAttempts.length === 0 ? (
                    <div className="text-center py-8">
                      <BookOpen className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                      <p className="text-muted-foreground">No quiz attempts yet</p>
                      <p className="text-sm text-muted-foreground mb-4">Complete some quizzes to see your progress here</p>
                      <Button onClick={() => setCurrentView('quizzes')}>
                        Take Your First Quiz
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {performanceData.recentAttempts.map((attempt) => (
                        <div key={attempt.id} className="flex items-center justify-between p-4 border rounded-lg">
                          <div className="flex items-center space-x-4">
                            <CheckCircle className="h-5 w-5 text-green-500" />
                            <div>
                              <h4 className="font-semibold">{attempt.quizTitle}</h4>
                              <p className="text-sm text-muted-foreground">
                                Completed {new Date(attempt.completedAt).toLocaleDateString()}
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            <Badge variant={getScoreBadgeVariant(attempt.accuracy)}>
                              {attempt.score}/{attempt.total} ({attempt.accuracy}%)
                            </Badge>
                            <p className="text-sm text-muted-foreground mt-1">
                              {Math.round(attempt.timeTaken / 60)}m {attempt.timeTaken % 60}s
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="topics" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Topic Mastery</CardTitle>
                  <CardDescription>Your understanding across different subjects</CardDescription>
                </CardHeader>
                <CardContent>
                  {Object.entries(performanceData.topicMastery).length === 0 ? (
                    <div className="text-center py-8">
                      <BarChart3 className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                      <p className="text-muted-foreground">No topic data available</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {Object.entries(performanceData.topicMastery).map(([topic, mastery]) => (
                        <div key={topic}>
                          <div className="flex justify-between mb-2">
                            <span className="text-sm font-medium">{topic}</span>
                            <span className="text-sm text-muted-foreground">{mastery.toFixed(1)}%</span>
                          </div>
                          <Progress value={mastery} className="h-2" />
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="insights" className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center">
                      <AlertTriangle className="h-5 w-5 text-amber-500 mr-2" />
                      Areas to Improve
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {performanceData.weakTopics.length === 0 ? (
                      <p className="text-muted-foreground">Great job! No weak areas identified.</p>
                    ) : (
                      <div className="space-y-2">
                        {performanceData.weakTopics.map((topic) => (
                          <Badge key={topic} variant="outline" className="mr-2">
                            {topic}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
                
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center">
                      <TrendingUp className="h-5 w-5 text-green-500 mr-2" />
                      Recent Improvements
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {performanceData.improvements.length === 0 ? (
                      <p className="text-muted-foreground">Complete more quizzes to track improvements.</p>
                    ) : (
                      <div className="space-y-2">
                        {performanceData.improvements.map((improvement, index) => (
                          <div key={index} className="flex items-center">
                            <CheckCircle className="h-4 w-4 text-green-500 mr-2" />
                            <span className="text-sm">{improvement}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          </Tabs>
            </CardContent>
          </Card>
        </motion.div>
      </motion.div>
    </div>
  );
}
