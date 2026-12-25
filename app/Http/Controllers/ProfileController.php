<?php

namespace App\Http\Controllers;

use App\Http\Requests\ProfileUpdateRequest;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Redirect;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class ProfileController extends Controller
{
    /**
     * Display the user's profile form.
     */
    public function edit(Request $request): Response
    {
        return Inertia::render('frontend/account/Profile', [
            'user' => $request->user()->only('id', 'name', 'email', 'avatar', 'created_at'),
        ]);
    }

    /**
     * Update the user's profile information.
     */
    public function update(ProfileUpdateRequest $request): RedirectResponse
    {
        $validated = $request->validated();
        $avatar = $validated['avatar'] ?? null;
        unset($validated['avatar']);

        $user = $request->user();
        $oldAvatar = $user->avatar;
        $user->fill($validated);

        if ($user->isDirty('email')) {
            $user->email_verified_at = null;
        }

        if ($avatar) {
            $storedPath = $avatar->store('profile-photos', 'public');
            $user->avatar = '/storage/'.ltrim($storedPath, '/');
        }

        $user->save();

        if ($avatar && $oldAvatar) {
            $oldAvatarPath = parse_url($oldAvatar, PHP_URL_PATH) ?: $oldAvatar;
            if (str_starts_with($oldAvatarPath, '/storage/profile-photos/')) {
                Storage::disk('public')->delete(substr($oldAvatarPath, strlen('/storage/')));
            }
        }

        return Redirect::route('account.profile')->with('success', 'Profile updated.');
    }

    /**
     * Delete the user's account.
     */
    public function destroy(Request $request): RedirectResponse
    {
        $request->validate([
            'password' => ['required', 'current_password'],
        ]);

        $user = $request->user();

        Auth::logout();

        $user->delete();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return Redirect::to('/');
    }
}
