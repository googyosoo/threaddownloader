import { NextResponse } from 'next/server';
import * as cheerio from 'cheerio';

export async function GET(request) {
    const { searchParams } = new URL(request.url);
    const url = searchParams.get('url');

    if (!url) {
        return NextResponse.json({ error: 'URL is required' }, { status: 400 });
    }

    try {
        // Basic validation to ensure it's a threads.net URL
        if (!url.includes('threads.net')) {
            return NextResponse.json({ error: 'Invalid Threads URL' }, { status: 400 });
        }

        // Fetch the page content
        // User-Agent is important to avoid being blocked immediately, though Threads is tough.
        const response = await fetch(url, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
                'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
                'Accept-Language': 'en-US,en;q=0.5',
            },
        });

        if (!response.ok) {
            throw new Error(`Failed to fetch page: ${response.status}`);
        }

        const html = await response.text();
        const $ = cheerio.load(html);

        // Attempt to find Open Graph tags
        const videoUrl = $('meta[property="og:video"]').attr('content');
        const imageUrl = $('meta[property="og:image"]').attr('content');
        const title = $('meta[property="og:title"]').attr('content') || 'Threads Video';
        const description = $('meta[property="og:description"]').attr('content');

        if (!videoUrl) {
            // Fallback: Try to find JSON-LD or other script tags if OG tags are missing
            // Sometimes Threads puts data in a script tag
            // For now, let's return a specific error if no video found
            return NextResponse.json({ error: 'No video found in this post. Make sure the post contains a video.' }, { status: 404 });
        }

        return NextResponse.json({
            videoUrl,
            imageUrl,
            title,
            description
        });

    } catch (error) {
        console.error('Error fetching Threads post:', error);
        return NextResponse.json({ error: 'Failed to analyze the URL. Please try again.' }, { status: 500 });
    }
}
