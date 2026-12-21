# Cinematic character chapter

The homepage uses a photographic scroll sequence between HeroStage and HomeAbout. The hero and its hologram are independent. The approved three-pose sheet is encoded as dilshan.webp. Five supplementary generated walking frames live in stride.webp. The browser removes the connected light backdrop and draws a single frame per scroll update. This is a finite 2D sequence with a held wave and simulated ascent, without skeletal motion or independent foot placement.

The chapter is enabled by default after deployment. Set DIGITAL_TWIN_ENABLED=false at build time to omit it. Reduced motion, forced colors, data saver and asset errors skip it. Native scroll, Skip to About and anchor navigation remain available. Verify the hosted preview on a touch device and desktop, including reverse scroll and direct anchor links. Run node --test tools/digital-twin/*.test.mjs using Node 24.
