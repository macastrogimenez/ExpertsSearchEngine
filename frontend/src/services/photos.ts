import personPhotoLinks from '../assets/person_photo_links_complete.csv?raw'

export default function photoUrlsByUuid (): Map<string, string>{
        return new Map(
        personPhotoLinks.trim().split(/\r?\n/).slice(1).map((row) => {
            const [uuid, photoUrl] = row.split(',')
            return [uuid.toLowerCase(), photoUrl] as const
        }),
    )
}