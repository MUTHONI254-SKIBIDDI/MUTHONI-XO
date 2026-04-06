import { useState, useEffect } from 'react';
import { GoogleGenAI } from "@google/genai";
import { UserProfile } from '../types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Search, BookOpen, ExternalLink, Sparkles, Loader2 } from 'lucide-react';
import Markdown from 'react-markdown';
import { motion } from 'motion/react';

interface LearningHubProps {
  profile: UserProfile;
}

export default function LearningHub({ profile }: LearningHubProps) {
  const [loading, setLoading] = useState(false);
  const [insights, setInsights] = useState<string | null>(null);
  const [selectedSkill, setSelectedSkill] = useState<string | null>(
    profile.skillsToLearn.length > 0 ? profile.skillsToLearn[0] : null
  );

  const fetchInsights = async (skill: string) => {
    setLoading(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Provide a comprehensive learning guide for the skill: "${skill}". 
        Include:
        1. Current trends and why it's valuable in 2026.
        2. Top 3 recommended online resources (courses, documentation, or communities).
        3. A suggested 4-week roadmap for a beginner.
        4. Common pitfalls to avoid.
        Use Google Search to find the most up-to-date and accurate information.`,
        config: {
          tools: [{ googleSearch: {} }],
        },
      });

      setInsights(response.text || "No insights found.");
    } catch (error) {
      console.error('Gemini Error:', error);
      setInsights("Failed to fetch insights. Please try again later.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedSkill) {
      fetchInsights(selectedSkill);
    }
  }, [selectedSkill]);

  if (profile.skillsToLearn.length === 0) {
    return (
      <Card className="border-dashed">
        <CardContent className="flex flex-col items-center justify-center py-12 text-center space-y-4">
          <BookOpen className="w-12 h-12 text-slate-300" />
          <div className="space-y-1">
            <h3 className="font-semibold text-lg">No skills to learn yet</h3>
            <p className="text-slate-500 max-w-xs">Add some skills you want to learn in your profile to see tailored resources here.</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col space-y-4">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-amber-500" />
          <h2 className="text-xl font-bold">Learning Hub</h2>
        </div>
        <p className="text-slate-500">AI-powered insights and resources for your learning journey.</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {profile.skillsToLearn.map((skill, idx) => (
          <Button
            key={`${skill}-${idx}`}
            variant={selectedSkill === skill ? "default" : "outline"}
            size="sm"
            onClick={() => setSelectedSkill(skill)}
            className="rounded-full"
          >
            {skill}
          </Button>
        ))}
      </div>

      <Card className="overflow-hidden border-none shadow-lg bg-white/50 backdrop-blur">
        <CardHeader className="border-b bg-slate-50/50">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <CardTitle className="flex items-center gap-2">
                <Search className="w-4 h-4 text-primary" />
                Insights for {selectedSkill}
              </CardTitle>
              <CardDescription>Powered by Gemini & Google Search</CardDescription>
            </div>
            {loading && <Loader2 className="w-5 h-5 animate-spin text-primary" />}
          </div>
        </CardHeader>
        <CardContent className="p-6">
          {loading ? (
            <div className="space-y-4 py-8">
              <div className="h-4 bg-slate-200 rounded animate-pulse w-3/4"></div>
              <div className="h-4 bg-slate-200 rounded animate-pulse w-full"></div>
              <div className="h-4 bg-slate-200 rounded animate-pulse w-5/6"></div>
              <div className="h-4 bg-slate-200 rounded animate-pulse w-2/3"></div>
            </div>
          ) : insights ? (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="prose prose-slate max-w-none dark:prose-invert"
            >
              <div className="markdown-body">
                <Markdown>{insights}</Markdown>
              </div>
            </motion.div>
          ) : (
            <div className="text-center py-12 text-slate-500">
              Select a skill to see insights.
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="bg-primary/5 border-primary/10">
          <CardHeader>
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <BookOpen className="w-4 h-4" />
              Learning Tip
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-slate-600">
              Consistency is key. Try to spend at least 15 minutes a day practicing your new skill.
            </p>
          </CardContent>
        </Card>
        <Card className="bg-amber-50 border-amber-100">
          <CardHeader>
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-500" />
              SkillSwap Tip
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-slate-600">
              Found a great resource? Share it with your matches to build stronger connections!
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
