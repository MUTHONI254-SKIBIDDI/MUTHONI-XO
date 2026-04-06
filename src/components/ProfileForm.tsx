import React, { useState } from 'react';
import { User } from 'firebase/auth';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { UserProfile, Skill } from '../types';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { Badge } from './ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { X, Plus } from 'lucide-react';
import { toast } from 'sonner';

interface ProfileFormProps {
  user: User;
  initialData?: UserProfile | null;
  onComplete?: () => void;
}

export default function ProfileForm({ user, initialData, onComplete }: ProfileFormProps) {
  const [displayName, setDisplayName] = useState(initialData?.displayName || user.displayName || '');
  const [bio, setBio] = useState(initialData?.bio || '');
  const [skillsToTeach, setSkillsToTeach] = useState<Skill[]>(initialData?.skillsToTeach || []);
  const [skillsToLearn, setSkillsToLearn] = useState<string[]>(initialData?.skillsToLearn || []);
  
  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillLevel, setNewSkillLevel] = useState<Skill['level']>('Beginner');
  const [newLearnSkill, setNewLearnSkill] = useState('');

  const [saving, setSaving] = useState(false);

  const handleAddSkillToTeach = () => {
    if (!newSkillName.trim()) return;
    if (skillsToTeach.some(s => s.name.toLowerCase() === newSkillName.toLowerCase())) {
      toast.error('Skill already added');
      return;
    }
    setSkillsToTeach([...skillsToTeach, { name: newSkillName.trim(), level: newSkillLevel }]);
    setNewSkillName('');
  };

  const handleRemoveSkillToTeach = (name: string) => {
    setSkillsToTeach(skillsToTeach.filter(s => s.name !== name));
  };

  const handleAddSkillToLearn = () => {
    if (!newLearnSkill.trim()) return;
    if (skillsToLearn.some(s => s.toLowerCase() === newLearnSkill.toLowerCase())) {
      toast.error('Skill already added');
      return;
    }
    setSkillsToLearn([...skillsToLearn, newLearnSkill.trim()]);
    setNewLearnSkill('');
  };

  const handleRemoveSkillToLearn = (name: string) => {
    setSkillsToLearn(skillsToLearn.filter(s => s !== name));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) return toast.error('Display name is required');
    if (skillsToTeach.length === 0) return toast.error('Add at least one skill to teach');
    if (skillsToLearn.length === 0) return toast.error('Add at least one skill to learn');

    setSaving(true);
    try {
      const profileData: any = {
        uid: user.uid,
        displayName,
        photoURL: user.photoURL || '',
        bio,
        skillsToTeach,
        skillsToLearn,
        createdAt: initialData?.createdAt || serverTimestamp(),
      };

      if (!initialData) {
        profileData.walletBalance = 0;
      }

      await setDoc(doc(db, 'users', user.uid), profileData, { merge: true });
      toast.success('Profile updated successfully');
      onComplete?.();
    } catch (error) {
      console.error('Profile Update Error:', error);
      toast.error('Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>{initialData ? 'Edit Profile' : 'Complete Your Profile'}</CardTitle>
        <CardDescription>Tell the community what you can teach and what you want to learn.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="displayName">Display Name</Label>
            <Input 
              id="displayName" 
              value={displayName} 
              onChange={(e) => setDisplayName(e.target.value)} 
              placeholder="How should people call you?"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="bio">Bio</Label>
            <Textarea 
              id="bio" 
              value={bio} 
              onChange={(e) => setBio(e.target.value)} 
              placeholder="Tell us about your background and goals..."
              className="h-24"
            />
          </div>

          <div className="space-y-4 p-4 border rounded-lg bg-slate-50/50">
            <Label className="text-base font-semibold">What I Can Teach</Label>
            <div className="flex gap-2">
              <Input 
                value={newSkillName} 
                onChange={(e) => setNewSkillName(e.target.value)} 
                placeholder="e.g. Python, Cooking, Yoga"
              />
              <Select value={newSkillLevel} onValueChange={(v: Skill['level']) => setNewSkillLevel(v)}>
                <SelectTrigger className="w-[140px]">
                  <SelectValue placeholder="Level" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Beginner">Beginner</SelectItem>
                  <SelectItem value="Intermediate">Intermediate</SelectItem>
                  <SelectItem value="Expert">Expert</SelectItem>
                </SelectContent>
              </Select>
              <Button type="button" size="icon" onClick={handleAddSkillToTeach}>
                <Plus className="w-4 h-4" />
              </Button>
            </div>
            <div className="flex flex-wrap gap-2">
              {skillsToTeach.map((skill, idx) => (
                <Badge key={`${skill.name}-${skill.level}-${idx}`} variant="secondary" className="px-3 py-1 gap-2">
                  {skill.name} ({skill.level})
                  <X 
                    className="w-3 h-3 cursor-pointer hover:text-destructive" 
                    onClick={() => handleRemoveSkillToTeach(skill.name)}
                  />
                </Badge>
              ))}
            </div>
          </div>

          <div className="space-y-4 p-4 border rounded-lg bg-slate-50/50">
            <Label className="text-base font-semibold">What I Want to Learn</Label>
            <div className="flex gap-2">
              <Input 
                value={newLearnSkill} 
                onChange={(e) => setNewLearnSkill(e.target.value)} 
                placeholder="e.g. Spanish, Marketing, Piano"
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddSkillToLearn())}
              />
              <Button type="button" size="icon" onClick={handleAddSkillToLearn}>
                <Plus className="w-4 h-4" />
              </Button>
            </div>
            <div className="flex flex-wrap gap-2">
              {skillsToLearn.map((skill, idx) => (
                <Badge key={`${skill}-${idx}`} variant="outline" className="px-3 py-1 gap-2 bg-white">
                  {skill}
                  <X 
                    className="w-3 h-3 cursor-pointer hover:text-destructive" 
                    onClick={() => handleRemoveSkillToLearn(skill)}
                  />
                </Badge>
              ))}
            </div>
          </div>

          <Button type="submit" className="w-full" disabled={saving}>
            {saving ? 'Saving...' : initialData ? 'Update Profile' : 'Start Swapping'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
