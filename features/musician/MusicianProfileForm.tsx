import { baulApi } from '@/api/baulApi';
import { getErrorMessage } from '@/api/errorMessages';
import type { MusicianProfile } from '@/api/types';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { z } from 'zod';

const profileSchema = z.object({
  displayName: z.string().trim().min(1, 'Display name is required.').max(80, 'Max 80 characters.'),
  bio: z.string().max(1200, 'Bio must be 1200 characters or less.'),
  genres: z
    .array(z.string().trim().min(1).max(40))
    .max(10, 'You can list up to 10 genres.')
    .refine((items) => new Set(items.map((i) => i.toLowerCase())).size === items.length, {
      message: 'Genres must be unique.',
    }),
  avatarUrl: z
    .string()
    .trim()
    .refine((val) => val === '' || /^https?:\/\/.+/.test(val), {
      message: 'Avatar URL must start with http:// or https://',
    }),
});

interface Props {
  initialProfile?: MusicianProfile | null;
  onSaved: () => void;
}

export function MusicianProfileForm({ initialProfile, onSaved }: Props) {
  const qc = useQueryClient();
  const [displayName, setDisplayName] = useState(initialProfile?.displayName ?? '');
  const [bio, setBio] = useState(initialProfile?.bio ?? '');
  const [genresText, setGenresText] = useState((initialProfile?.genres ?? []).join(', '));
  const [avatarUrl, setAvatarUrl] = useState(initialProfile?.avatarUrl ?? '');

  useEffect(() => {
    if (initialProfile) {
      setDisplayName(initialProfile.displayName);
      setBio(initialProfile.bio);
      setGenresText(initialProfile.genres.join(', '));
      setAvatarUrl(initialProfile.avatarUrl ?? '');
    }
  }, [initialProfile]);

  const mutation = useMutation({
    mutationFn: baulApi.upsertMusicianProfile,
    onSuccess: (saved) => {
      qc.invalidateQueries({ queryKey: ['me'] });
      qc.setQueryData(['musician', saved.id], saved);
      Alert.alert('Saved', 'Your musician profile has been updated.');
      onSaved();
    },
    onError: (error) => {
      Alert.alert('Save Failed', getErrorMessage(error));
    },
  });

  const handleSave = () => {
    const parsedGenres = genresText
      .split(',')
      .map((g) => g.trim())
      .filter(Boolean);

    const parsed = profileSchema.safeParse({
      displayName,
      bio,
      genres: parsedGenres,
      avatarUrl,
    });

    if (!parsed.success) {
      Alert.alert('Validation Error', parsed.error.issues[0]?.message ?? 'Invalid input.');
      return;
    }

    mutation.mutate({
      displayName: parsed.data.displayName,
      bio: parsed.data.bio,
      genres: parsed.data.genres,
      avatarUrl: parsed.data.avatarUrl ? parsed.data.avatarUrl : null,
    });
  };

  return (
    <View style={styles.card}>
      <Text style={styles.sectionTitle}>
        {initialProfile ? 'Edit Musician Profile' : 'Become a Musician'}
      </Text>

      <Text style={styles.label}>Display Name *</Text>
      <TextInput
        style={styles.input}
        placeholder="e.g. Ada Music"
        value={displayName}
        onChangeText={setDisplayName}
        maxLength={80}
      />

      <Text style={styles.label}>Genres (comma-separated, up to 10)</Text>
      <TextInput
        style={styles.input}
        placeholder="e.g. Jazz, Acoustic, Folk"
        value={genresText}
        onChangeText={setGenresText}
      />

      <Text style={styles.label}>Bio</Text>
      <TextInput
        style={[styles.input, styles.multiline]}
        placeholder="Tell listeners about your music and instruments..."
        value={bio}
        onChangeText={setBio}
        multiline
        maxLength={1200}
      />

      <Text style={styles.label}>Avatar URL (optional)</Text>
      <TextInput
        style={styles.input}
        placeholder="https://example.com/avatar.jpg"
        autoCapitalize="none"
        value={avatarUrl}
        onChangeText={setAvatarUrl}
      />

      <Pressable
        style={[styles.button, mutation.isPending && styles.buttonDisabled]}
        onPress={handleSave}
        disabled={mutation.isPending}
      >
        <Text style={styles.buttonText}>
          {mutation.isPending
            ? 'Saving...'
            : initialProfile
              ? 'Save Profile'
              : 'Create Musician Profile'}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    marginTop: 16,
  },
  sectionTitle: { fontSize: 18, fontWeight: '700', marginBottom: 12 },
  label: { fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 6 },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    marginBottom: 12,
  },
  multiline: { minHeight: 90, textAlignVertical: 'top' },
  button: {
    backgroundColor: '#111827',
    paddingVertical: 13,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 4,
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: '#fff', fontSize: 15, fontWeight: '600' },
});
